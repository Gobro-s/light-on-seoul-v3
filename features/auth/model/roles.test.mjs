// node --experimental-strip-types features/auth/model/roles.test.mjs
import assert from "node:assert/strict";
import { requiredRole, landingFor } from "./roles.ts";

assert.equal(requiredRole("/admin"), "admin");
assert.equal(requiredRole("/admin/calls"), "admin");
assert.equal(requiredRole("/administrator"), null);
assert.equal(requiredRole("/s/1"), null);
assert.equal(requiredRole("/shop/apply"), "shop");
assert.equal(landingFor("shop", "/shop/apply"), "/shop/apply");
assert.equal(landingFor("shop", "/admin"), "/shop");           // 남의 역할 주소로 보내지 않는다
assert.equal(landingFor("artist", "//evil.com/artist"), "/artist"); // 다른 사이트로 보내지 않는다
assert.equal(landingFor("maker", null), "/maker");
console.log("roles 검사 통과");
