# API tests

Za te primere zaženi Shelfie z demo bazo po [navodilih](../README.md#running-locally). Za ročni prikaz uporabiva `curl` in Cenetov račun. Vsi endpointi so v [OpenAPI](../docs/api/openapi.yaml), v aplikaciji pa jih lahko odpreš na `/docs`.

```sh
base_url=http://localhost:3000
curl -i "$base_url/health"
curl -i "$base_url/health/ready"
curl -i "$base_url/api/me"
```

Prva dva klica vrneta `200`, če aplikacija in baza delujeta. Klic `/api/me` brez prijave vrne `401`.

```sh
cookie_jar=$(mktemp)
curl -i -c "$cookie_jar" -H 'Content-Type: application/json' \
  -d '{"email":"cene@shelfie.test","password":"shelfie-demo"}' "$base_url/api/auth/login"
curl -i -b "$cookie_jar" "$base_url/api/me"
```

V odgovoru `/api/me` poglej ID Cenetove knjižnice v `libraries`. Pri sveži demo bazi je običajno `1`. Nato isti ID uporabi pri obeh klicih.

```sh
library_id=1
curl -i -b "$cookie_jar" "$base_url/api/libraries/$library_id/loans"
curl -i -b "$cookie_jar" "$base_url/api/libraries/$library_id/members"
rm -f "$cookie_jar"
```

Cene za svoje izposoje dobi `200`. Za seznam članov dobi `403` z `application/problem+json`, ker je v tej knjižnici navaden član. Če se prijaviš kot Bojan, isti klic za seznam članov vrne `200`.
