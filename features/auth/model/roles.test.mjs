// node --experimental-strip-types features/auth/model/roles.test.mjs
import assert from "node:assert/strict";
import { allowedRoles, landingFor } from "./roles.ts";

assert.deepEqual(allowedRoles("/city"), ["admin"]);
assert.deepEqual(allowedRoles("/ops/scans"), ["admin"]);
assert.deepEqual(allowedRoles("/shop/gacha"), ["shop"]);
assert.deepEqual(allowedRoles("/artist/goods"), ["artist", "maker"]);
assert.equal(allowedRoles("/shop/login"), null);       // 입장 화면은 열어 둔다
assert.equal(allowedRoles("/artist/login"), null);
assert.equal(allowedRoles("/cityhall"), null);         // 비슷한 주소는 걸리지 않는다
assert.equal(allowedRoles("/citizen/q/w1"), null);     // 시민은 로그인 없음
assert.equal(allowedRoles("/s/1"), null);
assert.equal(landingFor("admin", "/ops/scans"), "/ops/scans");
assert.equal(landingFor("maker", "/artist/goods"), "/artist/goods");
assert.equal(landingFor("shop", "/city"), "/shop");          // 남의 역할 주소로 보내지 않는다
assert.equal(landingFor("artist", "//evil.com/artist"), "/artist"); // 다른 사이트로 보내지 않는다
assert.equal(landingFor("admin", null), "/city");
console.log("roles 검사 14건 통과");
