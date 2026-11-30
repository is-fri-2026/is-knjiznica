-- Rules from docs/data-model.md that a CHECK / UNIQUE / FOREIGN KEY cannot express.
-- The service layer checks all of them first and answers with a friendly Problem Details;
-- these triggers are the safety net. Each raises SQLSTATE 23514 (check_violation) with
-- the rule name as the constraint, so the API can map it to 409 Conflict.

-- ---------------------------------------------------------------------------
-- 1. Every library has at least one active admin.
--    Deferred to COMMIT, so "create library + add admin" and "promote B, demote A"
--    work inside one transaction. Deleting the whole library is allowed.
-- ---------------------------------------------------------------------------
CREATE FUNCTION shelfie_check_library_has_admin(p_library_id integer) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM libraries WHERE id = p_library_id)
     AND NOT EXISTS (
       SELECT 1 FROM memberships
       WHERE library_id = p_library_id AND role = 'admin' AND status = 'active'
     ) THEN
    RAISE EXCEPTION 'Library % must keep at least one active admin', p_library_id
      USING ERRCODE = 'check_violation', CONSTRAINT = 'library_has_admin';
  END IF;
END;
$$;
--> statement-breakpoint
CREATE FUNCTION shelfie_memberships_admin_trigger() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM shelfie_check_library_has_admin(OLD.library_id);
  IF TG_OP = 'UPDATE' AND NEW.library_id <> OLD.library_id THEN
    PERFORM shelfie_check_library_has_admin(NEW.library_id);
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER memberships_keep_admin
  AFTER UPDATE OR DELETE ON memberships
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION shelfie_memberships_admin_trigger();
--> statement-breakpoint
CREATE FUNCTION shelfie_libraries_admin_trigger() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM shelfie_check_library_has_admin(NEW.id);
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER libraries_need_admin
  AFTER INSERT ON libraries
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION shelfie_libraries_admin_trigger();
--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 2. A copy that is on loan or on hold can be neither deleted nor withdrawn (rule 7).
--    Deleting the whole library is allowed (the library row is already gone).
-- ---------------------------------------------------------------------------
CREATE FUNCTION shelfie_copies_guard_trigger() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status IN ('on_loan', 'on_hold')
       AND EXISTS (SELECT 1 FROM libraries WHERE id = OLD.library_id) THEN
      RAISE EXCEPTION 'Copy % is %, it cannot be deleted', OLD.id, OLD.status
        USING ERRCODE = 'check_violation', CONSTRAINT = 'copy_in_circulation';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.status IN ('on_loan', 'on_hold') AND NEW.status = 'withdrawn' THEN
    RAISE EXCEPTION 'Copy % is %, it cannot be withdrawn', OLD.id, OLD.status
      USING ERRCODE = 'check_violation', CONSTRAINT = 'copy_in_circulation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER copies_guard
  BEFORE UPDATE OF status OR DELETE ON copies
  FOR EACH ROW EXECUTE FUNCTION shelfie_copies_guard_trigger();
--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 3. Loans: the borrower is an active member of the library, and the copy can be
--    checked out: `available`, or `on_hold` for a `ready` reservation of this borrower
--    (rule 5). Checked when the loan is created, before the copy goes `on_loan`.
-- ---------------------------------------------------------------------------
CREATE FUNCTION shelfie_loans_checkout_trigger() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_status copy_status;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = NEW.user_id AND library_id = NEW.library_id AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'User % is not an active member of library %', NEW.user_id, NEW.library_id
      USING ERRCODE = 'check_violation', CONSTRAINT = 'loan_borrower_active_member';
  END IF;

  SELECT status INTO v_status FROM copies WHERE id = NEW.copy_id FOR UPDATE;

  IF v_status = 'available' THEN
    RETURN NEW;
  END IF;
  IF v_status = 'on_hold' AND EXISTS (
    SELECT 1 FROM reservations
    WHERE copy_id = NEW.copy_id AND user_id = NEW.user_id AND status = 'ready'
  ) THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Copy % is % and cannot be checked out by user %', NEW.copy_id, v_status, NEW.user_id
    USING ERRCODE = 'check_violation', CONSTRAINT = 'loan_copy_available';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER loans_checkout
  BEFORE INSERT ON loans
  FOR EACH ROW EXECUTE FUNCTION shelfie_loans_checkout_trigger();
--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- 4. Reservations are made by active members of the library.
-- ---------------------------------------------------------------------------
CREATE FUNCTION shelfie_reservations_member_trigger() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = NEW.user_id AND library_id = NEW.library_id AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'User % is not an active member of library %', NEW.user_id, NEW.library_id
      USING ERRCODE = 'check_violation', CONSTRAINT = 'reservation_member_active';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER reservations_member
  BEFORE INSERT ON reservations
  FOR EACH ROW EXECUTE FUNCTION shelfie_reservations_member_trigger();
