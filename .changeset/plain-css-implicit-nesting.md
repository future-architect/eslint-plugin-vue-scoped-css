---
"eslint-plugin-vue-scoped-css": patch
---

Fixed nested rules without `&` in plain CSS being resolved without their parent rule (e.g. false `no-unused-selector` reports inside `:deep()`).
