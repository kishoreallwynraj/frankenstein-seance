/**
* @vue/shared v3.5.24
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
// @__NO_SIDE_EFFECTS__
function Cs(e) {
  const t = /* @__PURE__ */ Object.create(null);
  for (const s of e.split(",")) t[s] = 1;
  return (s) => s in t;
}
const U = {}, Ye = [], Ce = () => {
}, Rn = () => !1, Bt = (e) => e.charCodeAt(0) === 111 && e.charCodeAt(1) === 110 && // uppercase letter
(e.charCodeAt(2) > 122 || e.charCodeAt(2) < 97), Ts = (e) => e.startsWith("onUpdate:"), q = Object.assign, Es = (e, t) => {
  const s = e.indexOf(t);
  s > -1 && e.splice(s, 1);
}, Fi = Object.prototype.hasOwnProperty, D = (e, t) => Fi.call(e, t), O = Array.isArray, ft = (e) => Kt(e) === "[object Map]", Ni = (e) => Kt(e) === "[object Set]", R = (e) => typeof e == "function", z = (e) => typeof e == "string", tt = (e) => typeof e == "symbol", k = (e) => e !== null && typeof e == "object", Mn = (e) => (k(e) || R(e)) && R(e.then) && R(e.catch), Di = Object.prototype.toString, Kt = (e) => Di.call(e), ji = (e) => Kt(e).slice(8, -1), As = (e) => Kt(e) === "[object Object]", Ps = (e) => z(e) && e !== "NaN" && e[0] !== "-" && "" + parseInt(e, 10) === e, ut = /* @__PURE__ */ Cs(
  // the leading comma is intentional so empty string "" is also included
  ",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"
), kt = (e) => {
  const t = /* @__PURE__ */ Object.create(null);
  return (s) => t[s] || (t[s] = e(s));
}, Hi = /-\w/g, he = kt(
  (e) => e.replace(Hi, (t) => t.slice(1).toUpperCase())
), Li = /\B([A-Z])/g, ue = kt(
  (e) => e.replace(Li, "-$1").toLowerCase()
), In = kt((e) => e.charAt(0).toUpperCase() + e.slice(1)), es = kt(
  (e) => e ? `on${In(e)}` : ""
), He = (e, t) => !Object.is(e, t), ts = (e, ...t) => {
  for (let s = 0; s < e.length; s++)
    e[s](...t);
}, Fn = (e, t, s, n = !1) => {
  Object.defineProperty(e, t, {
    configurable: !0,
    enumerable: !1,
    writable: n,
    value: s
  });
}, $i = (e) => {
  const t = parseFloat(e);
  return isNaN(t) ? e : t;
}, Zs = (e) => {
  const t = z(e) ? Number(e) : NaN;
  return isNaN(t) ? e : t;
};
let Qs;
const qt = () => Qs || (Qs = typeof globalThis < "u" ? globalThis : typeof self < "u" ? self : typeof window < "u" ? window : typeof global < "u" ? global : {});
function Os(e) {
  if (O(e)) {
    const t = {};
    for (let s = 0; s < e.length; s++) {
      const n = e[s], i = z(n) ? Bi(n) : Os(n);
      if (i)
        for (const r in i)
          t[r] = i[r];
    }
    return t;
  } else if (z(e) || k(e))
    return e;
}
const Vi = /;(?![^(]*\))/g, Ui = /:([^]+)/, Wi = /\/\*[^]*?\*\//g;
function Bi(e) {
  const t = {};
  return e.replace(Wi, "").split(Vi).forEach((s) => {
    if (s) {
      const n = s.split(Ui);
      n.length > 1 && (t[n[0].trim()] = n[1].trim());
    }
  }), t;
}
function mt(e) {
  let t = "";
  if (z(e))
    t = e;
  else if (O(e))
    for (let s = 0; s < e.length; s++) {
      const n = mt(e[s]);
      n && (t += n + " ");
    }
  else if (k(e))
    for (const s in e)
      e[s] && (t += s + " ");
  return t.trim();
}
const Ki = "itemscope,allowfullscreen,formnovalidate,ismap,nomodule,novalidate,readonly", ki = /* @__PURE__ */ Cs(Ki);
function Nn(e) {
  return !!e || e === "";
}
/**
* @vue/reactivity v3.5.24
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let oe;
class qi {
  constructor(t = !1) {
    this.detached = t, this._active = !0, this._on = 0, this.effects = [], this.cleanups = [], this._isPaused = !1, this.parent = oe, !t && oe && (this.index = (oe.scopes || (oe.scopes = [])).push(
      this
    ) - 1);
  }
  get active() {
    return this._active;
  }
  pause() {
    if (this._active) {
      this._isPaused = !0;
      let t, s;
      if (this.scopes)
        for (t = 0, s = this.scopes.length; t < s; t++)
          this.scopes[t].pause();
      for (t = 0, s = this.effects.length; t < s; t++)
        this.effects[t].pause();
    }
  }
  /**
   * Resumes the effect scope, including all child scopes and effects.
   */
  resume() {
    if (this._active && this._isPaused) {
      this._isPaused = !1;
      let t, s;
      if (this.scopes)
        for (t = 0, s = this.scopes.length; t < s; t++)
          this.scopes[t].resume();
      for (t = 0, s = this.effects.length; t < s; t++)
        this.effects[t].resume();
    }
  }
  run(t) {
    if (this._active) {
      const s = oe;
      try {
        return oe = this, t();
      } finally {
        oe = s;
      }
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  on() {
    ++this._on === 1 && (this.prevScope = oe, oe = this);
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  off() {
    this._on > 0 && --this._on === 0 && (oe = this.prevScope, this.prevScope = void 0);
  }
  stop(t) {
    if (this._active) {
      this._active = !1;
      let s, n;
      for (s = 0, n = this.effects.length; s < n; s++)
        this.effects[s].stop();
      for (this.effects.length = 0, s = 0, n = this.cleanups.length; s < n; s++)
        this.cleanups[s]();
      if (this.cleanups.length = 0, this.scopes) {
        for (s = 0, n = this.scopes.length; s < n; s++)
          this.scopes[s].stop(!0);
        this.scopes.length = 0;
      }
      if (!this.detached && this.parent && !t) {
        const i = this.parent.scopes.pop();
        i && i !== this && (this.parent.scopes[this.index] = i, i.index = this.index);
      }
      this.parent = void 0;
    }
  }
}
function zi() {
  return oe;
}
let V;
const ss = /* @__PURE__ */ new WeakSet();
class Dn {
  constructor(t) {
    this.fn = t, this.deps = void 0, this.depsTail = void 0, this.flags = 5, this.next = void 0, this.cleanup = void 0, this.scheduler = void 0, oe && oe.active && oe.effects.push(this);
  }
  pause() {
    this.flags |= 64;
  }
  resume() {
    this.flags & 64 && (this.flags &= -65, ss.has(this) && (ss.delete(this), this.trigger()));
  }
  /**
   * @internal
   */
  notify() {
    this.flags & 2 && !(this.flags & 32) || this.flags & 8 || Hn(this);
  }
  run() {
    if (!(this.flags & 1))
      return this.fn();
    this.flags |= 2, en(this), Ln(this);
    const t = V, s = de;
    V = this, de = !0;
    try {
      return this.fn();
    } finally {
      $n(this), V = t, de = s, this.flags &= -3;
    }
  }
  stop() {
    if (this.flags & 1) {
      for (let t = this.deps; t; t = t.nextDep)
        Is(t);
      this.deps = this.depsTail = void 0, en(this), this.onStop && this.onStop(), this.flags &= -2;
    }
  }
  trigger() {
    this.flags & 64 ? ss.add(this) : this.scheduler ? this.scheduler() : this.runIfDirty();
  }
  /**
   * @internal
   */
  runIfDirty() {
    ds(this) && this.run();
  }
  get dirty() {
    return ds(this);
  }
}
let jn = 0, at, ht;
function Hn(e, t = !1) {
  if (e.flags |= 8, t) {
    e.next = ht, ht = e;
    return;
  }
  e.next = at, at = e;
}
function Rs() {
  jn++;
}
function Ms() {
  if (--jn > 0)
    return;
  if (ht) {
    let t = ht;
    for (ht = void 0; t; ) {
      const s = t.next;
      t.next = void 0, t.flags &= -9, t = s;
    }
  }
  let e;
  for (; at; ) {
    let t = at;
    for (at = void 0; t; ) {
      const s = t.next;
      if (t.next = void 0, t.flags &= -9, t.flags & 1)
        try {
          t.trigger();
        } catch (n) {
          e || (e = n);
        }
      t = s;
    }
  }
  if (e) throw e;
}
function Ln(e) {
  for (let t = e.deps; t; t = t.nextDep)
    t.version = -1, t.prevActiveLink = t.dep.activeLink, t.dep.activeLink = t;
}
function $n(e) {
  let t, s = e.depsTail, n = s;
  for (; n; ) {
    const i = n.prevDep;
    n.version === -1 ? (n === s && (s = i), Is(n), Gi(n)) : t = n, n.dep.activeLink = n.prevActiveLink, n.prevActiveLink = void 0, n = i;
  }
  e.deps = t, e.depsTail = s;
}
function ds(e) {
  for (let t = e.deps; t; t = t.nextDep)
    if (t.dep.version !== t.version || t.dep.computed && (Vn(t.dep.computed) || t.dep.version !== t.version))
      return !0;
  return !!e._dirty;
}
function Vn(e) {
  if (e.flags & 4 && !(e.flags & 16) || (e.flags &= -17, e.globalVersion === bt) || (e.globalVersion = bt, !e.isSSR && e.flags & 128 && (!e.deps && !e._dirty || !ds(e))))
    return;
  e.flags |= 2;
  const t = e.dep, s = V, n = de;
  V = e, de = !0;
  try {
    Ln(e);
    const i = e.fn(e._value);
    (t.version === 0 || He(i, e._value)) && (e.flags |= 128, e._value = i, t.version++);
  } catch (i) {
    throw t.version++, i;
  } finally {
    V = s, de = n, $n(e), e.flags &= -3;
  }
}
function Is(e, t = !1) {
  const { dep: s, prevSub: n, nextSub: i } = e;
  if (n && (n.nextSub = i, e.prevSub = void 0), i && (i.prevSub = n, e.nextSub = void 0), s.subs === e && (s.subs = n, !n && s.computed)) {
    s.computed.flags &= -5;
    for (let r = s.computed.deps; r; r = r.nextDep)
      Is(r, !0);
  }
  !t && !--s.sc && s.map && s.map.delete(s.key);
}
function Gi(e) {
  const { prevDep: t, nextDep: s } = e;
  t && (t.nextDep = s, e.prevDep = void 0), s && (s.prevDep = t, e.nextDep = void 0);
}
let de = !0;
const Un = [];
function Oe() {
  Un.push(de), de = !1;
}
function Re() {
  const e = Un.pop();
  de = e === void 0 ? !0 : e;
}
function en(e) {
  const { cleanup: t } = e;
  if (e.cleanup = void 0, t) {
    const s = V;
    V = void 0;
    try {
      t();
    } finally {
      V = s;
    }
  }
}
let bt = 0;
class Yi {
  constructor(t, s) {
    this.sub = t, this.dep = s, this.version = s.version, this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
  }
}
class Fs {
  // TODO isolatedDeclarations "__v_skip"
  constructor(t) {
    this.computed = t, this.version = 0, this.activeLink = void 0, this.subs = void 0, this.map = void 0, this.key = void 0, this.sc = 0, this.__v_skip = !0;
  }
  track(t) {
    if (!V || !de || V === this.computed)
      return;
    let s = this.activeLink;
    if (s === void 0 || s.sub !== V)
      s = this.activeLink = new Yi(V, this), V.deps ? (s.prevDep = V.depsTail, V.depsTail.nextDep = s, V.depsTail = s) : V.deps = V.depsTail = s, Wn(s);
    else if (s.version === -1 && (s.version = this.version, s.nextDep)) {
      const n = s.nextDep;
      n.prevDep = s.prevDep, s.prevDep && (s.prevDep.nextDep = n), s.prevDep = V.depsTail, s.nextDep = void 0, V.depsTail.nextDep = s, V.depsTail = s, V.deps === s && (V.deps = n);
    }
    return s;
  }
  trigger(t) {
    this.version++, bt++, this.notify(t);
  }
  notify(t) {
    Rs();
    try {
      for (let s = this.subs; s; s = s.prevSub)
        s.sub.notify() && s.sub.dep.notify();
    } finally {
      Ms();
    }
  }
}
function Wn(e) {
  if (e.dep.sc++, e.sub.flags & 4) {
    const t = e.dep.computed;
    if (t && !e.dep.subs) {
      t.flags |= 20;
      for (let n = t.deps; n; n = n.nextDep)
        Wn(n);
    }
    const s = e.dep.subs;
    s !== e && (e.prevSub = s, s && (s.nextSub = e)), e.dep.subs = e;
  }
}
const ps = /* @__PURE__ */ new WeakMap(), qe = Symbol(
  ""
), gs = Symbol(
  ""
), xt = Symbol(
  ""
);
function J(e, t, s) {
  if (de && V) {
    let n = ps.get(e);
    n || ps.set(e, n = /* @__PURE__ */ new Map());
    let i = n.get(s);
    i || (n.set(s, i = new Fs()), i.map = n, i.key = s), i.track();
  }
}
function Pe(e, t, s, n, i, r) {
  const o = ps.get(e);
  if (!o) {
    bt++;
    return;
  }
  const l = (f) => {
    f && f.trigger();
  };
  if (Rs(), t === "clear")
    o.forEach(l);
  else {
    const f = O(e), d = f && Ps(s);
    if (f && s === "length") {
      const a = Number(n);
      o.forEach((p, S) => {
        (S === "length" || S === xt || !tt(S) && S >= a) && l(p);
      });
    } else
      switch ((s !== void 0 || o.has(void 0)) && l(o.get(s)), d && l(o.get(xt)), t) {
        case "add":
          f ? d && l(o.get("length")) : (l(o.get(qe)), ft(e) && l(o.get(gs)));
          break;
        case "delete":
          f || (l(o.get(qe)), ft(e) && l(o.get(gs)));
          break;
        case "set":
          ft(e) && l(o.get(qe));
          break;
      }
  }
  Ms();
}
function ze(e) {
  const t = j(e);
  return t === e ? t : (J(t, "iterate", xt), ae(e) ? t : t.map(Y));
}
function zt(e) {
  return J(e = j(e), "iterate", xt), e;
}
const Ji = {
  __proto__: null,
  [Symbol.iterator]() {
    return ns(this, Symbol.iterator, Y);
  },
  concat(...e) {
    return ze(this).concat(
      ...e.map((t) => O(t) ? ze(t) : t)
    );
  },
  entries() {
    return ns(this, "entries", (e) => (e[1] = Y(e[1]), e));
  },
  every(e, t) {
    return Ee(this, "every", e, t, void 0, arguments);
  },
  filter(e, t) {
    return Ee(this, "filter", e, t, (s) => s.map(Y), arguments);
  },
  find(e, t) {
    return Ee(this, "find", e, t, Y, arguments);
  },
  findIndex(e, t) {
    return Ee(this, "findIndex", e, t, void 0, arguments);
  },
  findLast(e, t) {
    return Ee(this, "findLast", e, t, Y, arguments);
  },
  findLastIndex(e, t) {
    return Ee(this, "findLastIndex", e, t, void 0, arguments);
  },
  // flat, flatMap could benefit from ARRAY_ITERATE but are not straight-forward to implement
  forEach(e, t) {
    return Ee(this, "forEach", e, t, void 0, arguments);
  },
  includes(...e) {
    return is(this, "includes", e);
  },
  indexOf(...e) {
    return is(this, "indexOf", e);
  },
  join(e) {
    return ze(this).join(e);
  },
  // keys() iterator only reads `length`, no optimization required
  lastIndexOf(...e) {
    return is(this, "lastIndexOf", e);
  },
  map(e, t) {
    return Ee(this, "map", e, t, void 0, arguments);
  },
  pop() {
    return ot(this, "pop");
  },
  push(...e) {
    return ot(this, "push", e);
  },
  reduce(e, ...t) {
    return tn(this, "reduce", e, t);
  },
  reduceRight(e, ...t) {
    return tn(this, "reduceRight", e, t);
  },
  shift() {
    return ot(this, "shift");
  },
  // slice could use ARRAY_ITERATE but also seems to beg for range tracking
  some(e, t) {
    return Ee(this, "some", e, t, void 0, arguments);
  },
  splice(...e) {
    return ot(this, "splice", e);
  },
  toReversed() {
    return ze(this).toReversed();
  },
  toSorted(e) {
    return ze(this).toSorted(e);
  },
  toSpliced(...e) {
    return ze(this).toSpliced(...e);
  },
  unshift(...e) {
    return ot(this, "unshift", e);
  },
  values() {
    return ns(this, "values", Y);
  }
};
function ns(e, t, s) {
  const n = zt(e), i = n[t]();
  return n !== e && !ae(e) && (i._next = i.next, i.next = () => {
    const r = i._next();
    return r.done || (r.value = s(r.value)), r;
  }), i;
}
const Xi = Array.prototype;
function Ee(e, t, s, n, i, r) {
  const o = zt(e), l = o !== e && !ae(e), f = o[t];
  if (f !== Xi[t]) {
    const p = f.apply(e, r);
    return l ? Y(p) : p;
  }
  let d = s;
  o !== e && (l ? d = function(p, S) {
    return s.call(this, Y(p), S, e);
  } : s.length > 2 && (d = function(p, S) {
    return s.call(this, p, S, e);
  }));
  const a = f.call(o, d, n);
  return l && i ? i(a) : a;
}
function tn(e, t, s, n) {
  const i = zt(e);
  let r = s;
  return i !== e && (ae(e) ? s.length > 3 && (r = function(o, l, f) {
    return s.call(this, o, l, f, e);
  }) : r = function(o, l, f) {
    return s.call(this, o, Y(l), f, e);
  }), i[t](r, ...n);
}
function is(e, t, s) {
  const n = j(e);
  J(n, "iterate", xt);
  const i = n[t](...s);
  return (i === -1 || i === !1) && Hs(s[0]) ? (s[0] = j(s[0]), n[t](...s)) : i;
}
function ot(e, t, s = []) {
  Oe(), Rs();
  const n = j(e)[t].apply(e, s);
  return Ms(), Re(), n;
}
const Zi = /* @__PURE__ */ Cs("__proto__,__v_isRef,__isVue"), Bn = new Set(
  /* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((e) => e !== "arguments" && e !== "caller").map((e) => Symbol[e]).filter(tt)
);
function Qi(e) {
  tt(e) || (e = String(e));
  const t = j(this);
  return J(t, "has", e), t.hasOwnProperty(e);
}
class Kn {
  constructor(t = !1, s = !1) {
    this._isReadonly = t, this._isShallow = s;
  }
  get(t, s, n) {
    if (s === "__v_skip") return t.__v_skip;
    const i = this._isReadonly, r = this._isShallow;
    if (s === "__v_isReactive")
      return !i;
    if (s === "__v_isReadonly")
      return i;
    if (s === "__v_isShallow")
      return r;
    if (s === "__v_raw")
      return n === (i ? r ? fr : Gn : r ? zn : qn).get(t) || // receiver is not the reactive proxy, but has the same prototype
      // this means the receiver is a user proxy of the reactive proxy
      Object.getPrototypeOf(t) === Object.getPrototypeOf(n) ? t : void 0;
    const o = O(t);
    if (!i) {
      let f;
      if (o && (f = Ji[s]))
        return f;
      if (s === "hasOwnProperty")
        return Qi;
    }
    const l = Reflect.get(
      t,
      s,
      // if this is a proxy wrapping a ref, return methods using the raw ref
      // as receiver so that we don't have to call `toRaw` on the ref in all
      // its class methods
      X(t) ? t : n
    );
    if ((tt(s) ? Bn.has(s) : Zi(s)) || (i || J(t, "get", s), r))
      return l;
    if (X(l)) {
      const f = o && Ps(s) ? l : l.value;
      return i && k(f) ? ms(f) : f;
    }
    return k(l) ? i ? ms(l) : Ds(l) : l;
  }
}
class kn extends Kn {
  constructor(t = !1) {
    super(!1, t);
  }
  set(t, s, n, i) {
    let r = t[s];
    if (!this._isShallow) {
      const f = $e(r);
      if (!ae(n) && !$e(n) && (r = j(r), n = j(n)), !O(t) && X(r) && !X(n))
        return f || (r.value = n), !0;
    }
    const o = O(t) && Ps(s) ? Number(s) < t.length : D(t, s), l = Reflect.set(
      t,
      s,
      n,
      X(t) ? t : i
    );
    return t === j(i) && (o ? He(n, r) && Pe(t, "set", s, n) : Pe(t, "add", s, n)), l;
  }
  deleteProperty(t, s) {
    const n = D(t, s);
    t[s];
    const i = Reflect.deleteProperty(t, s);
    return i && n && Pe(t, "delete", s, void 0), i;
  }
  has(t, s) {
    const n = Reflect.has(t, s);
    return (!tt(s) || !Bn.has(s)) && J(t, "has", s), n;
  }
  ownKeys(t) {
    return J(
      t,
      "iterate",
      O(t) ? "length" : qe
    ), Reflect.ownKeys(t);
  }
}
class er extends Kn {
  constructor(t = !1) {
    super(!0, t);
  }
  set(t, s) {
    return !0;
  }
  deleteProperty(t, s) {
    return !0;
  }
}
const tr = /* @__PURE__ */ new kn(), sr = /* @__PURE__ */ new er(), nr = /* @__PURE__ */ new kn(!0);
const _s = (e) => e, Rt = (e) => Reflect.getPrototypeOf(e);
function ir(e, t, s) {
  return function(...n) {
    const i = this.__v_raw, r = j(i), o = ft(r), l = e === "entries" || e === Symbol.iterator && o, f = e === "keys" && o, d = i[e](...n), a = s ? _s : t ? jt : Y;
    return !t && J(
      r,
      "iterate",
      f ? gs : qe
    ), {
      // iterator protocol
      next() {
        const { value: p, done: S } = d.next();
        return S ? { value: p, done: S } : {
          value: l ? [a(p[0]), a(p[1])] : a(p),
          done: S
        };
      },
      // iterable protocol
      [Symbol.iterator]() {
        return this;
      }
    };
  };
}
function Mt(e) {
  return function(...t) {
    return e === "delete" ? !1 : e === "clear" ? void 0 : this;
  };
}
function rr(e, t) {
  const s = {
    get(i) {
      const r = this.__v_raw, o = j(r), l = j(i);
      e || (He(i, l) && J(o, "get", i), J(o, "get", l));
      const { has: f } = Rt(o), d = t ? _s : e ? jt : Y;
      if (f.call(o, i))
        return d(r.get(i));
      if (f.call(o, l))
        return d(r.get(l));
      r !== o && r.get(i);
    },
    get size() {
      const i = this.__v_raw;
      return !e && J(j(i), "iterate", qe), i.size;
    },
    has(i) {
      const r = this.__v_raw, o = j(r), l = j(i);
      return e || (He(i, l) && J(o, "has", i), J(o, "has", l)), i === l ? r.has(i) : r.has(i) || r.has(l);
    },
    forEach(i, r) {
      const o = this, l = o.__v_raw, f = j(l), d = t ? _s : e ? jt : Y;
      return !e && J(f, "iterate", qe), l.forEach((a, p) => i.call(r, d(a), d(p), o));
    }
  };
  return q(
    s,
    e ? {
      add: Mt("add"),
      set: Mt("set"),
      delete: Mt("delete"),
      clear: Mt("clear")
    } : {
      add(i) {
        !t && !ae(i) && !$e(i) && (i = j(i));
        const r = j(this);
        return Rt(r).has.call(r, i) || (r.add(i), Pe(r, "add", i, i)), this;
      },
      set(i, r) {
        !t && !ae(r) && !$e(r) && (r = j(r));
        const o = j(this), { has: l, get: f } = Rt(o);
        let d = l.call(o, i);
        d || (i = j(i), d = l.call(o, i));
        const a = f.call(o, i);
        return o.set(i, r), d ? He(r, a) && Pe(o, "set", i, r) : Pe(o, "add", i, r), this;
      },
      delete(i) {
        const r = j(this), { has: o, get: l } = Rt(r);
        let f = o.call(r, i);
        f || (i = j(i), f = o.call(r, i)), l && l.call(r, i);
        const d = r.delete(i);
        return f && Pe(r, "delete", i, void 0), d;
      },
      clear() {
        const i = j(this), r = i.size !== 0, o = i.clear();
        return r && Pe(
          i,
          "clear",
          void 0,
          void 0
        ), o;
      }
    }
  ), [
    "keys",
    "values",
    "entries",
    Symbol.iterator
  ].forEach((i) => {
    s[i] = ir(i, e, t);
  }), s;
}
function Ns(e, t) {
  const s = rr(e, t);
  return (n, i, r) => i === "__v_isReactive" ? !e : i === "__v_isReadonly" ? e : i === "__v_raw" ? n : Reflect.get(
    D(s, i) && i in n ? s : n,
    i,
    r
  );
}
const or = {
  get: /* @__PURE__ */ Ns(!1, !1)
}, lr = {
  get: /* @__PURE__ */ Ns(!1, !0)
}, cr = {
  get: /* @__PURE__ */ Ns(!0, !1)
};
const qn = /* @__PURE__ */ new WeakMap(), zn = /* @__PURE__ */ new WeakMap(), Gn = /* @__PURE__ */ new WeakMap(), fr = /* @__PURE__ */ new WeakMap();
function ur(e) {
  switch (e) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0;
  }
}
function ar(e) {
  return e.__v_skip || !Object.isExtensible(e) ? 0 : ur(ji(e));
}
function Ds(e) {
  return $e(e) ? e : js(
    e,
    !1,
    tr,
    or,
    qn
  );
}
function hr(e) {
  return js(
    e,
    !1,
    nr,
    lr,
    zn
  );
}
function ms(e) {
  return js(
    e,
    !0,
    sr,
    cr,
    Gn
  );
}
function js(e, t, s, n, i) {
  if (!k(e) || e.__v_raw && !(t && e.__v_isReactive))
    return e;
  const r = ar(e);
  if (r === 0)
    return e;
  const o = i.get(e);
  if (o)
    return o;
  const l = new Proxy(
    e,
    r === 2 ? n : s
  );
  return i.set(e, l), l;
}
function Je(e) {
  return $e(e) ? Je(e.__v_raw) : !!(e && e.__v_isReactive);
}
function $e(e) {
  return !!(e && e.__v_isReadonly);
}
function ae(e) {
  return !!(e && e.__v_isShallow);
}
function Hs(e) {
  return e ? !!e.__v_raw : !1;
}
function j(e) {
  const t = e && e.__v_raw;
  return t ? j(t) : e;
}
function dr(e) {
  return !D(e, "__v_skip") && Object.isExtensible(e) && Fn(e, "__v_skip", !0), e;
}
const Y = (e) => k(e) ? Ds(e) : e, jt = (e) => k(e) ? ms(e) : e;
function X(e) {
  return e ? e.__v_isRef === !0 : !1;
}
function pr(e) {
  return gr(e, !1);
}
function gr(e, t) {
  return X(e) ? e : new _r(e, t);
}
class _r {
  constructor(t, s) {
    this.dep = new Fs(), this.__v_isRef = !0, this.__v_isShallow = !1, this._rawValue = s ? t : j(t), this._value = s ? t : Y(t), this.__v_isShallow = s;
  }
  get value() {
    return this.dep.track(), this._value;
  }
  set value(t) {
    const s = this._rawValue, n = this.__v_isShallow || ae(t) || $e(t);
    t = n ? t : j(t), He(t, s) && (this._rawValue = t, this._value = n ? t : Y(t), this.dep.trigger());
  }
}
function Yn(e) {
  return X(e) ? e.value : e;
}
const mr = {
  get: (e, t, s) => t === "__v_raw" ? e : Yn(Reflect.get(e, t, s)),
  set: (e, t, s, n) => {
    const i = e[t];
    return X(i) && !X(s) ? (i.value = s, !0) : Reflect.set(e, t, s, n);
  }
};
function Jn(e) {
  return Je(e) ? e : new Proxy(e, mr);
}
class br {
  constructor(t, s, n) {
    this.fn = t, this.setter = s, this._value = void 0, this.dep = new Fs(this), this.__v_isRef = !0, this.deps = void 0, this.depsTail = void 0, this.flags = 16, this.globalVersion = bt - 1, this.next = void 0, this.effect = this, this.__v_isReadonly = !s, this.isSSR = n;
  }
  /**
   * @internal
   */
  notify() {
    if (this.flags |= 16, !(this.flags & 8) && // avoid infinite self recursion
    V !== this)
      return Hn(this, !0), !0;
  }
  get value() {
    const t = this.dep.track();
    return Vn(this), t && (t.version = this.dep.version), this._value;
  }
  set value(t) {
    this.setter && this.setter(t);
  }
}
function xr(e, t, s = !1) {
  let n, i;
  return R(e) ? n = e : (n = e.get, i = e.set), new br(n, i, s);
}
const It = {}, Ht = /* @__PURE__ */ new WeakMap();
let ke;
function vr(e, t = !1, s = ke) {
  if (s) {
    let n = Ht.get(s);
    n || Ht.set(s, n = []), n.push(e);
  }
}
function yr(e, t, s = U) {
  const { immediate: n, deep: i, once: r, scheduler: o, augmentJob: l, call: f } = s, d = (A) => i ? A : ae(A) || i === !1 || i === 0 ? je(A, 1) : je(A);
  let a, p, S, C, M = !1, F = !1;
  if (X(e) ? (p = () => e.value, M = ae(e)) : Je(e) ? (p = () => d(e), M = !0) : O(e) ? (F = !0, M = e.some((A) => Je(A) || ae(A)), p = () => e.map((A) => {
    if (X(A))
      return A.value;
    if (Je(A))
      return d(A);
    if (R(A))
      return f ? f(A, 2) : A();
  })) : R(e) ? t ? p = f ? () => f(e, 2) : e : p = () => {
    if (S) {
      Oe();
      try {
        S();
      } finally {
        Re();
      }
    }
    const A = ke;
    ke = a;
    try {
      return f ? f(e, 3, [C]) : e(C);
    } finally {
      ke = A;
    }
  } : p = Ce, t && i) {
    const A = p, G = i === !0 ? 1 / 0 : i;
    p = () => je(A(), G);
  }
  const Z = zi(), N = () => {
    a.stop(), Z && Z.active && Es(Z.effects, a);
  };
  if (r && t) {
    const A = t;
    t = (...G) => {
      A(...G), N();
    };
  }
  let W = F ? new Array(e.length).fill(It) : It;
  const K = (A) => {
    if (!(!(a.flags & 1) || !a.dirty && !A))
      if (t) {
        const G = a.run();
        if (i || M || (F ? G.some((Ie, pe) => He(Ie, W[pe])) : He(G, W))) {
          S && S();
          const Ie = ke;
          ke = a;
          try {
            const pe = [
              G,
              // pass undefined as the old value when it's changed for the first time
              W === It ? void 0 : F && W[0] === It ? [] : W,
              C
            ];
            W = G, f ? f(t, 3, pe) : (
              // @ts-expect-error
              t(...pe)
            );
          } finally {
            ke = Ie;
          }
        }
      } else
        a.run();
  };
  return l && l(K), a = new Dn(p), a.scheduler = o ? () => o(K, !1) : K, C = (A) => vr(A, !1, a), S = a.onStop = () => {
    const A = Ht.get(a);
    if (A) {
      if (f)
        f(A, 4);
      else
        for (const G of A) G();
      Ht.delete(a);
    }
  }, t ? n ? K(!0) : W = a.run() : o ? o(K.bind(null, !0), !0) : a.run(), N.pause = a.pause.bind(a), N.resume = a.resume.bind(a), N.stop = N, N;
}
function je(e, t = 1 / 0, s) {
  if (t <= 0 || !k(e) || e.__v_skip || (s = s || /* @__PURE__ */ new Map(), (s.get(e) || 0) >= t))
    return e;
  if (s.set(e, t), t--, X(e))
    je(e.value, t, s);
  else if (O(e))
    for (let n = 0; n < e.length; n++)
      je(e[n], t, s);
  else if (Ni(e) || ft(e))
    e.forEach((n) => {
      je(n, t, s);
    });
  else if (As(e)) {
    for (const n in e)
      je(e[n], t, s);
    for (const n of Object.getOwnPropertySymbols(e))
      Object.prototype.propertyIsEnumerable.call(e, n) && je(e[n], t, s);
  }
  return e;
}
/**
* @vue/runtime-core v3.5.24
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
function St(e, t, s, n) {
  try {
    return n ? e(...n) : e();
  } catch (i) {
    Gt(i, t, s);
  }
}
function Te(e, t, s, n) {
  if (R(e)) {
    const i = St(e, t, s, n);
    return i && Mn(i) && i.catch((r) => {
      Gt(r, t, s);
    }), i;
  }
  if (O(e)) {
    const i = [];
    for (let r = 0; r < e.length; r++)
      i.push(Te(e[r], t, s, n));
    return i;
  }
}
function Gt(e, t, s, n = !0) {
  const i = t ? t.vnode : null, { errorHandler: r, throwUnhandledErrorInProduction: o } = t && t.appContext.config || U;
  if (t) {
    let l = t.parent;
    const f = t.proxy, d = `https://vuejs.org/error-reference/#runtime-${s}`;
    for (; l; ) {
      const a = l.ec;
      if (a) {
        for (let p = 0; p < a.length; p++)
          if (a[p](e, f, d) === !1)
            return;
      }
      l = l.parent;
    }
    if (r) {
      Oe(), St(r, null, 10, [
        e,
        f,
        d
      ]), Re();
      return;
    }
  }
  wr(e, s, i, n, o);
}
function wr(e, t, s, n = !0, i = !1) {
  if (i)
    throw e;
  console.error(e);
}
const te = [];
let ve = -1;
const Xe = [];
let Ne = null, Ge = 0;
const Xn = /* @__PURE__ */ Promise.resolve();
let Lt = null;
function Zn(e) {
  const t = Lt || Xn;
  return e ? t.then(this ? e.bind(this) : e) : t;
}
function Sr(e) {
  let t = ve + 1, s = te.length;
  for (; t < s; ) {
    const n = t + s >>> 1, i = te[n], r = vt(i);
    r < e || r === e && i.flags & 2 ? t = n + 1 : s = n;
  }
  return t;
}
function Ls(e) {
  if (!(e.flags & 1)) {
    const t = vt(e), s = te[te.length - 1];
    !s || // fast path when the job id is larger than the tail
    !(e.flags & 2) && t >= vt(s) ? te.push(e) : te.splice(Sr(t), 0, e), e.flags |= 1, Qn();
  }
}
function Qn() {
  Lt || (Lt = Xn.then(ti));
}
function Cr(e) {
  O(e) ? Xe.push(...e) : Ne && e.id === -1 ? Ne.splice(Ge + 1, 0, e) : e.flags & 1 || (Xe.push(e), e.flags |= 1), Qn();
}
function sn(e, t, s = ve + 1) {
  for (; s < te.length; s++) {
    const n = te[s];
    if (n && n.flags & 2) {
      if (e && n.id !== e.uid)
        continue;
      te.splice(s, 1), s--, n.flags & 4 && (n.flags &= -2), n(), n.flags & 4 || (n.flags &= -2);
    }
  }
}
function ei(e) {
  if (Xe.length) {
    const t = [...new Set(Xe)].sort(
      (s, n) => vt(s) - vt(n)
    );
    if (Xe.length = 0, Ne) {
      Ne.push(...t);
      return;
    }
    for (Ne = t, Ge = 0; Ge < Ne.length; Ge++) {
      const s = Ne[Ge];
      s.flags & 4 && (s.flags &= -2), s.flags & 8 || s(), s.flags &= -2;
    }
    Ne = null, Ge = 0;
  }
}
const vt = (e) => e.id == null ? e.flags & 2 ? -1 : 1 / 0 : e.id;
function ti(e) {
  try {
    for (ve = 0; ve < te.length; ve++) {
      const t = te[ve];
      t && !(t.flags & 8) && (t.flags & 4 && (t.flags &= -2), St(
        t,
        t.i,
        t.i ? 15 : 14
      ), t.flags & 4 || (t.flags &= -2));
    }
  } finally {
    for (; ve < te.length; ve++) {
      const t = te[ve];
      t && (t.flags &= -2);
    }
    ve = -1, te.length = 0, ei(), Lt = null, (te.length || Xe.length) && ti();
  }
}
let Se = null, si = null;
function $t(e) {
  const t = Se;
  return Se = e, si = e && e.type.__scopeId || null, t;
}
function Tr(e, t = Se, s) {
  if (!t || e._n)
    return e;
  const n = (...i) => {
    n._d && dn(-1);
    const r = $t(t);
    let o;
    try {
      o = e(...i);
    } finally {
      $t(r), n._d && dn(1);
    }
    return o;
  };
  return n._n = !0, n._c = !0, n._d = !0, n;
}
function Be(e, t, s, n) {
  const i = e.dirs, r = t && t.dirs;
  for (let o = 0; o < i.length; o++) {
    const l = i[o];
    r && (l.oldValue = r[o].value);
    let f = l.dir[n];
    f && (Oe(), Te(f, s, 8, [
      e.el,
      l,
      e,
      t
    ]), Re());
  }
}
const Er = Symbol("_vte"), Ar = (e) => e.__isTeleport, Pr = Symbol("_leaveCb");
function $s(e, t) {
  e.shapeFlag & 6 && e.component ? (e.transition = t, $s(e.component.subTree, t)) : e.shapeFlag & 128 ? (e.ssContent.transition = t.clone(e.ssContent), e.ssFallback.transition = t.clone(e.ssFallback)) : e.transition = t;
}
// @__NO_SIDE_EFFECTS__
function ni(e, t) {
  return R(e) ? (
    // #8236: extend call and options.name access are considered side-effects
    // by Rollup, so we have to wrap it in a pure-annotated IIFE.
    q({ name: e.name }, t, { setup: e })
  ) : e;
}
function ii(e) {
  e.ids = [e.ids[0] + e.ids[2]++ + "-", 0, 0];
}
const Vt = /* @__PURE__ */ new WeakMap();
function dt(e, t, s, n, i = !1) {
  if (O(e)) {
    e.forEach(
      (M, F) => dt(
        M,
        t && (O(t) ? t[F] : t),
        s,
        n,
        i
      )
    );
    return;
  }
  if (pt(n) && !i) {
    n.shapeFlag & 512 && n.type.__asyncResolved && n.component.subTree.component && dt(e, t, s, n.component.subTree);
    return;
  }
  const r = n.shapeFlag & 4 ? Ks(n.component) : n.el, o = i ? null : r, { i: l, r: f } = e, d = t && t.r, a = l.refs === U ? l.refs = {} : l.refs, p = l.setupState, S = j(p), C = p === U ? Rn : (M) => D(S, M);
  if (d != null && d !== f) {
    if (nn(t), z(d))
      a[d] = null, C(d) && (p[d] = null);
    else if (X(d)) {
      d.value = null;
      const M = t;
      M.k && (a[M.k] = null);
    }
  }
  if (R(f))
    St(f, l, 12, [o, a]);
  else {
    const M = z(f), F = X(f);
    if (M || F) {
      const Z = () => {
        if (e.f) {
          const N = M ? C(f) ? p[f] : a[f] : f.value;
          if (i)
            O(N) && Es(N, r);
          else if (O(N))
            N.includes(r) || N.push(r);
          else if (M)
            a[f] = [r], C(f) && (p[f] = a[f]);
          else {
            const W = [r];
            f.value = W, e.k && (a[e.k] = W);
          }
        } else M ? (a[f] = o, C(f) && (p[f] = o)) : F && (f.value = o, e.k && (a[e.k] = o));
      };
      if (o) {
        const N = () => {
          Z(), Vt.delete(e);
        };
        N.id = -1, Vt.set(e, N), ce(N, s);
      } else
        nn(e), Z();
    }
  }
}
function nn(e) {
  const t = Vt.get(e);
  t && (t.flags |= 8, Vt.delete(e));
}
qt().requestIdleCallback;
qt().cancelIdleCallback;
const pt = (e) => !!e.type.__asyncLoader, ri = (e) => e.type.__isKeepAlive;
function Or(e, t) {
  oi(e, "a", t);
}
function Rr(e, t) {
  oi(e, "da", t);
}
function oi(e, t, s = se) {
  const n = e.__wdc || (e.__wdc = () => {
    let i = s;
    for (; i; ) {
      if (i.isDeactivated)
        return;
      i = i.parent;
    }
    return e();
  });
  if (Yt(t, n, s), s) {
    let i = s.parent;
    for (; i && i.parent; )
      ri(i.parent.vnode) && Mr(n, t, s, i), i = i.parent;
  }
}
function Mr(e, t, s, n) {
  const i = Yt(
    t,
    e,
    n,
    !0
    /* prepend */
  );
  Vs(() => {
    Es(n[t], i);
  }, s);
}
function Yt(e, t, s = se, n = !1) {
  if (s) {
    const i = s[e] || (s[e] = []), r = t.__weh || (t.__weh = (...o) => {
      Oe();
      const l = Ct(s), f = Te(t, s, e, o);
      return l(), Re(), f;
    });
    return n ? i.unshift(r) : i.push(r), r;
  }
}
const Me = (e) => (t, s = se) => {
  (!wt || e === "sp") && Yt(e, (...n) => t(...n), s);
}, Ir = Me("bm"), li = Me("m"), Fr = Me(
  "bu"
), Nr = Me("u"), Dr = Me(
  "bum"
), Vs = Me("um"), jr = Me(
  "sp"
), Hr = Me("rtg"), Lr = Me("rtc");
function $r(e, t = se) {
  Yt("ec", e, t);
}
const Vr = Symbol.for("v-ndc");
function Ur(e, t, s, n) {
  let i;
  const r = s, o = O(e);
  if (o || z(e)) {
    const l = o && Je(e);
    let f = !1, d = !1;
    l && (f = !ae(e), d = $e(e), e = zt(e)), i = new Array(e.length);
    for (let a = 0, p = e.length; a < p; a++)
      i[a] = t(
        f ? d ? jt(Y(e[a])) : Y(e[a]) : e[a],
        a,
        void 0,
        r
      );
  } else if (typeof e == "number") {
    i = new Array(e);
    for (let l = 0; l < e; l++)
      i[l] = t(l + 1, l, void 0, r);
  } else if (k(e))
    if (e[Symbol.iterator])
      i = Array.from(
        e,
        (l, f) => t(l, f, void 0, r)
      );
    else {
      const l = Object.keys(e);
      i = new Array(l.length);
      for (let f = 0, d = l.length; f < d; f++) {
        const a = l[f];
        i[f] = t(e[a], a, f, r);
      }
    }
  else
    i = [];
  return i;
}
const bs = (e) => e ? Ai(e) ? Ks(e) : bs(e.parent) : null, gt = (
  // Move PURE marker to new line to workaround compiler discarding it
  // due to type annotation
  /* @__PURE__ */ q(/* @__PURE__ */ Object.create(null), {
    $: (e) => e,
    $el: (e) => e.vnode.el,
    $data: (e) => e.data,
    $props: (e) => e.props,
    $attrs: (e) => e.attrs,
    $slots: (e) => e.slots,
    $refs: (e) => e.refs,
    $parent: (e) => bs(e.parent),
    $root: (e) => bs(e.root),
    $host: (e) => e.ce,
    $emit: (e) => e.emit,
    $options: (e) => fi(e),
    $forceUpdate: (e) => e.f || (e.f = () => {
      Ls(e.update);
    }),
    $nextTick: (e) => e.n || (e.n = Zn.bind(e.proxy)),
    $watch: (e) => fo.bind(e)
  })
), rs = (e, t) => e !== U && !e.__isScriptSetup && D(e, t), Wr = {
  get({ _: e }, t) {
    if (t === "__v_skip")
      return !0;
    const { ctx: s, setupState: n, data: i, props: r, accessCache: o, type: l, appContext: f } = e;
    let d;
    if (t[0] !== "$") {
      const C = o[t];
      if (C !== void 0)
        switch (C) {
          case 1:
            return n[t];
          case 2:
            return i[t];
          case 4:
            return s[t];
          case 3:
            return r[t];
        }
      else {
        if (rs(n, t))
          return o[t] = 1, n[t];
        if (i !== U && D(i, t))
          return o[t] = 2, i[t];
        if (
          // only cache other properties when instance has declared (thus stable)
          // props
          (d = e.propsOptions[0]) && D(d, t)
        )
          return o[t] = 3, r[t];
        if (s !== U && D(s, t))
          return o[t] = 4, s[t];
        xs && (o[t] = 0);
      }
    }
    const a = gt[t];
    let p, S;
    if (a)
      return t === "$attrs" && J(e.attrs, "get", ""), a(e);
    if (
      // css module (injected by vue-loader)
      (p = l.__cssModules) && (p = p[t])
    )
      return p;
    if (s !== U && D(s, t))
      return o[t] = 4, s[t];
    if (
      // global properties
      S = f.config.globalProperties, D(S, t)
    )
      return S[t];
  },
  set({ _: e }, t, s) {
    const { data: n, setupState: i, ctx: r } = e;
    return rs(i, t) ? (i[t] = s, !0) : n !== U && D(n, t) ? (n[t] = s, !0) : D(e.props, t) || t[0] === "$" && t.slice(1) in e ? !1 : (r[t] = s, !0);
  },
  has({
    _: { data: e, setupState: t, accessCache: s, ctx: n, appContext: i, propsOptions: r, type: o }
  }, l) {
    let f, d;
    return !!(s[l] || e !== U && l[0] !== "$" && D(e, l) || rs(t, l) || (f = r[0]) && D(f, l) || D(n, l) || D(gt, l) || D(i.config.globalProperties, l) || (d = o.__cssModules) && d[l]);
  },
  defineProperty(e, t, s) {
    return s.get != null ? e._.accessCache[t] = 0 : D(s, "value") && this.set(e, t, s.value, null), Reflect.defineProperty(e, t, s);
  }
};
function rn(e) {
  return O(e) ? e.reduce(
    (t, s) => (t[s] = null, t),
    {}
  ) : e;
}
let xs = !0;
function Br(e) {
  const t = fi(e), s = e.proxy, n = e.ctx;
  xs = !1, t.beforeCreate && on(t.beforeCreate, e, "bc");
  const {
    // state
    data: i,
    computed: r,
    methods: o,
    watch: l,
    provide: f,
    inject: d,
    // lifecycle
    created: a,
    beforeMount: p,
    mounted: S,
    beforeUpdate: C,
    updated: M,
    activated: F,
    deactivated: Z,
    beforeDestroy: N,
    beforeUnmount: W,
    destroyed: K,
    unmounted: A,
    render: G,
    renderTracked: Ie,
    renderTriggered: pe,
    errorCaptured: Fe,
    serverPrefetch: Tt,
    // public API
    expose: Ve,
    inheritAttrs: st,
    // assets
    components: Et,
    directives: At,
    filters: Zt
  } = t;
  if (d && Kr(d, n, null), o)
    for (const B in o) {
      const L = o[B];
      R(L) && (n[B] = L.bind(s));
    }
  if (i) {
    const B = i.call(s, s);
    k(B) && (e.data = Ds(B));
  }
  if (xs = !0, r)
    for (const B in r) {
      const L = r[B], Ue = R(L) ? L.bind(s, s) : R(L.get) ? L.get.bind(s, s) : Ce, Pt = !R(L) && R(L.set) ? L.set.bind(s) : Ce, We = No({
        get: Ue,
        set: Pt
      });
      Object.defineProperty(n, B, {
        enumerable: !0,
        configurable: !0,
        get: () => We.value,
        set: (ge) => We.value = ge
      });
    }
  if (l)
    for (const B in l)
      ci(l[B], n, s, B);
  if (f) {
    const B = R(f) ? f.call(s) : f;
    Reflect.ownKeys(B).forEach((L) => {
      Jr(L, B[L]);
    });
  }
  a && on(a, e, "c");
  function Q(B, L) {
    O(L) ? L.forEach((Ue) => B(Ue.bind(s))) : L && B(L.bind(s));
  }
  if (Q(Ir, p), Q(li, S), Q(Fr, C), Q(Nr, M), Q(Or, F), Q(Rr, Z), Q($r, Fe), Q(Lr, Ie), Q(Hr, pe), Q(Dr, W), Q(Vs, A), Q(jr, Tt), O(Ve))
    if (Ve.length) {
      const B = e.exposed || (e.exposed = {});
      Ve.forEach((L) => {
        Object.defineProperty(B, L, {
          get: () => s[L],
          set: (Ue) => s[L] = Ue,
          enumerable: !0
        });
      });
    } else e.exposed || (e.exposed = {});
  G && e.render === Ce && (e.render = G), st != null && (e.inheritAttrs = st), Et && (e.components = Et), At && (e.directives = At), Tt && ii(e);
}
function Kr(e, t, s = Ce) {
  O(e) && (e = vs(e));
  for (const n in e) {
    const i = e[n];
    let r;
    k(i) ? "default" in i ? r = Ft(
      i.from || n,
      i.default,
      !0
    ) : r = Ft(i.from || n) : r = Ft(i), X(r) ? Object.defineProperty(t, n, {
      enumerable: !0,
      configurable: !0,
      get: () => r.value,
      set: (o) => r.value = o
    }) : t[n] = r;
  }
}
function on(e, t, s) {
  Te(
    O(e) ? e.map((n) => n.bind(t.proxy)) : e.bind(t.proxy),
    t,
    s
  );
}
function ci(e, t, s, n) {
  let i = n.includes(".") ? wi(s, n) : () => s[n];
  if (z(e)) {
    const r = t[e];
    R(r) && ls(i, r);
  } else if (R(e))
    ls(i, e.bind(s));
  else if (k(e))
    if (O(e))
      e.forEach((r) => ci(r, t, s, n));
    else {
      const r = R(e.handler) ? e.handler.bind(s) : t[e.handler];
      R(r) && ls(i, r, e);
    }
}
function fi(e) {
  const t = e.type, { mixins: s, extends: n } = t, {
    mixins: i,
    optionsCache: r,
    config: { optionMergeStrategies: o }
  } = e.appContext, l = r.get(t);
  let f;
  return l ? f = l : !i.length && !s && !n ? f = t : (f = {}, i.length && i.forEach(
    (d) => Ut(f, d, o, !0)
  ), Ut(f, t, o)), k(t) && r.set(t, f), f;
}
function Ut(e, t, s, n = !1) {
  const { mixins: i, extends: r } = t;
  r && Ut(e, r, s, !0), i && i.forEach(
    (o) => Ut(e, o, s, !0)
  );
  for (const o in t)
    if (!(n && o === "expose")) {
      const l = kr[o] || s && s[o];
      e[o] = l ? l(e[o], t[o]) : t[o];
    }
  return e;
}
const kr = {
  data: ln,
  props: cn,
  emits: cn,
  // objects
  methods: ct,
  computed: ct,
  // lifecycle
  beforeCreate: ee,
  created: ee,
  beforeMount: ee,
  mounted: ee,
  beforeUpdate: ee,
  updated: ee,
  beforeDestroy: ee,
  beforeUnmount: ee,
  destroyed: ee,
  unmounted: ee,
  activated: ee,
  deactivated: ee,
  errorCaptured: ee,
  serverPrefetch: ee,
  // assets
  components: ct,
  directives: ct,
  // watch
  watch: zr,
  // provide / inject
  provide: ln,
  inject: qr
};
function ln(e, t) {
  return t ? e ? function() {
    return q(
      R(e) ? e.call(this, this) : e,
      R(t) ? t.call(this, this) : t
    );
  } : t : e;
}
function qr(e, t) {
  return ct(vs(e), vs(t));
}
function vs(e) {
  if (O(e)) {
    const t = {};
    for (let s = 0; s < e.length; s++)
      t[e[s]] = e[s];
    return t;
  }
  return e;
}
function ee(e, t) {
  return e ? [...new Set([].concat(e, t))] : t;
}
function ct(e, t) {
  return e ? q(/* @__PURE__ */ Object.create(null), e, t) : t;
}
function cn(e, t) {
  return e ? O(e) && O(t) ? [.../* @__PURE__ */ new Set([...e, ...t])] : q(
    /* @__PURE__ */ Object.create(null),
    rn(e),
    rn(t ?? {})
  ) : t;
}
function zr(e, t) {
  if (!e) return t;
  if (!t) return e;
  const s = q(/* @__PURE__ */ Object.create(null), e);
  for (const n in t)
    s[n] = ee(e[n], t[n]);
  return s;
}
function ui() {
  return {
    app: null,
    config: {
      isNativeTag: Rn,
      performance: !1,
      globalProperties: {},
      optionMergeStrategies: {},
      errorHandler: void 0,
      warnHandler: void 0,
      compilerOptions: {}
    },
    mixins: [],
    components: {},
    directives: {},
    provides: /* @__PURE__ */ Object.create(null),
    optionsCache: /* @__PURE__ */ new WeakMap(),
    propsCache: /* @__PURE__ */ new WeakMap(),
    emitsCache: /* @__PURE__ */ new WeakMap()
  };
}
let Gr = 0;
function Yr(e, t) {
  return function(n, i = null) {
    R(n) || (n = q({}, n)), i != null && !k(i) && (i = null);
    const r = ui(), o = /* @__PURE__ */ new WeakSet(), l = [];
    let f = !1;
    const d = r.app = {
      _uid: Gr++,
      _component: n,
      _props: i,
      _container: null,
      _context: r,
      _instance: null,
      version: Do,
      get config() {
        return r.config;
      },
      set config(a) {
      },
      use(a, ...p) {
        return o.has(a) || (a && R(a.install) ? (o.add(a), a.install(d, ...p)) : R(a) && (o.add(a), a(d, ...p))), d;
      },
      mixin(a) {
        return r.mixins.includes(a) || r.mixins.push(a), d;
      },
      component(a, p) {
        return p ? (r.components[a] = p, d) : r.components[a];
      },
      directive(a, p) {
        return p ? (r.directives[a] = p, d) : r.directives[a];
      },
      mount(a, p, S) {
        if (!f) {
          const C = d._ceVNode || Le(n, i);
          return C.appContext = r, S === !0 ? S = "svg" : S === !1 && (S = void 0), e(C, a, S), f = !0, d._container = a, a.__vue_app__ = d, Ks(C.component);
        }
      },
      onUnmount(a) {
        l.push(a);
      },
      unmount() {
        f && (Te(
          l,
          d._instance,
          16
        ), e(null, d._container), delete d._container.__vue_app__);
      },
      provide(a, p) {
        return r.provides[a] = p, d;
      },
      runWithContext(a) {
        const p = Ze;
        Ze = d;
        try {
          return a();
        } finally {
          Ze = p;
        }
      }
    };
    return d;
  };
}
let Ze = null;
function Jr(e, t) {
  if (se) {
    let s = se.provides;
    const n = se.parent && se.parent.provides;
    n === s && (s = se.provides = Object.create(n)), s[e] = t;
  }
}
function Ft(e, t, s = !1) {
  const n = Po();
  if (n || Ze) {
    let i = Ze ? Ze._context.provides : n ? n.parent == null || n.ce ? n.vnode.appContext && n.vnode.appContext.provides : n.parent.provides : void 0;
    if (i && e in i)
      return i[e];
    if (arguments.length > 1)
      return s && R(t) ? t.call(n && n.proxy) : t;
  }
}
const ai = {}, hi = () => Object.create(ai), di = (e) => Object.getPrototypeOf(e) === ai;
function Xr(e, t, s, n = !1) {
  const i = {}, r = hi();
  e.propsDefaults = /* @__PURE__ */ Object.create(null), pi(e, t, i, r);
  for (const o in e.propsOptions[0])
    o in i || (i[o] = void 0);
  s ? e.props = n ? i : hr(i) : e.type.props ? e.props = i : e.props = r, e.attrs = r;
}
function Zr(e, t, s, n) {
  const {
    props: i,
    attrs: r,
    vnode: { patchFlag: o }
  } = e, l = j(i), [f] = e.propsOptions;
  let d = !1;
  if (
    // always force full diff in dev
    // - #1942 if hmr is enabled with sfc component
    // - vite#872 non-sfc component used by sfc component
    (n || o > 0) && !(o & 16)
  ) {
    if (o & 8) {
      const a = e.vnode.dynamicProps;
      for (let p = 0; p < a.length; p++) {
        let S = a[p];
        if (Jt(e.emitsOptions, S))
          continue;
        const C = t[S];
        if (f)
          if (D(r, S))
            C !== r[S] && (r[S] = C, d = !0);
          else {
            const M = he(S);
            i[M] = ys(
              f,
              l,
              M,
              C,
              e,
              !1
            );
          }
        else
          C !== r[S] && (r[S] = C, d = !0);
      }
    }
  } else {
    pi(e, t, i, r) && (d = !0);
    let a;
    for (const p in l)
      (!t || // for camelCase
      !D(t, p) && // it's possible the original props was passed in as kebab-case
      // and converted to camelCase (#955)
      ((a = ue(p)) === p || !D(t, a))) && (f ? s && // for camelCase
      (s[p] !== void 0 || // for kebab-case
      s[a] !== void 0) && (i[p] = ys(
        f,
        l,
        p,
        void 0,
        e,
        !0
      )) : delete i[p]);
    if (r !== l)
      for (const p in r)
        (!t || !D(t, p)) && (delete r[p], d = !0);
  }
  d && Pe(e.attrs, "set", "");
}
function pi(e, t, s, n) {
  const [i, r] = e.propsOptions;
  let o = !1, l;
  if (t)
    for (let f in t) {
      if (ut(f))
        continue;
      const d = t[f];
      let a;
      i && D(i, a = he(f)) ? !r || !r.includes(a) ? s[a] = d : (l || (l = {}))[a] = d : Jt(e.emitsOptions, f) || (!(f in n) || d !== n[f]) && (n[f] = d, o = !0);
    }
  if (r) {
    const f = j(s), d = l || U;
    for (let a = 0; a < r.length; a++) {
      const p = r[a];
      s[p] = ys(
        i,
        f,
        p,
        d[p],
        e,
        !D(d, p)
      );
    }
  }
  return o;
}
function ys(e, t, s, n, i, r) {
  const o = e[s];
  if (o != null) {
    const l = D(o, "default");
    if (l && n === void 0) {
      const f = o.default;
      if (o.type !== Function && !o.skipFactory && R(f)) {
        const { propsDefaults: d } = i;
        if (s in d)
          n = d[s];
        else {
          const a = Ct(i);
          n = d[s] = f.call(
            null,
            t
          ), a();
        }
      } else
        n = f;
      i.ce && i.ce._setProp(s, n);
    }
    o[
      0
      /* shouldCast */
    ] && (r && !l ? n = !1 : o[
      1
      /* shouldCastTrue */
    ] && (n === "" || n === ue(s)) && (n = !0));
  }
  return n;
}
const Qr = /* @__PURE__ */ new WeakMap();
function gi(e, t, s = !1) {
  const n = s ? Qr : t.propsCache, i = n.get(e);
  if (i)
    return i;
  const r = e.props, o = {}, l = [];
  let f = !1;
  if (!R(e)) {
    const a = (p) => {
      f = !0;
      const [S, C] = gi(p, t, !0);
      q(o, S), C && l.push(...C);
    };
    !s && t.mixins.length && t.mixins.forEach(a), e.extends && a(e.extends), e.mixins && e.mixins.forEach(a);
  }
  if (!r && !f)
    return k(e) && n.set(e, Ye), Ye;
  if (O(r))
    for (let a = 0; a < r.length; a++) {
      const p = he(r[a]);
      fn(p) && (o[p] = U);
    }
  else if (r)
    for (const a in r) {
      const p = he(a);
      if (fn(p)) {
        const S = r[a], C = o[p] = O(S) || R(S) ? { type: S } : q({}, S), M = C.type;
        let F = !1, Z = !0;
        if (O(M))
          for (let N = 0; N < M.length; ++N) {
            const W = M[N], K = R(W) && W.name;
            if (K === "Boolean") {
              F = !0;
              break;
            } else K === "String" && (Z = !1);
          }
        else
          F = R(M) && M.name === "Boolean";
        C[
          0
          /* shouldCast */
        ] = F, C[
          1
          /* shouldCastTrue */
        ] = Z, (F || D(C, "default")) && l.push(p);
      }
    }
  const d = [o, l];
  return k(e) && n.set(e, d), d;
}
function fn(e) {
  return e[0] !== "$" && !ut(e);
}
const Us = (e) => e === "_" || e === "_ctx" || e === "$stable", Ws = (e) => O(e) ? e.map(we) : [we(e)], eo = (e, t, s) => {
  if (t._n)
    return t;
  const n = Tr((...i) => Ws(t(...i)), s);
  return n._c = !1, n;
}, _i = (e, t, s) => {
  const n = e._ctx;
  for (const i in e) {
    if (Us(i)) continue;
    const r = e[i];
    if (R(r))
      t[i] = eo(i, r, n);
    else if (r != null) {
      const o = Ws(r);
      t[i] = () => o;
    }
  }
}, mi = (e, t) => {
  const s = Ws(t);
  e.slots.default = () => s;
}, bi = (e, t, s) => {
  for (const n in t)
    (s || !Us(n)) && (e[n] = t[n]);
}, to = (e, t, s) => {
  const n = e.slots = hi();
  if (e.vnode.shapeFlag & 32) {
    const i = t._;
    i ? (bi(n, t, s), s && Fn(n, "_", i, !0)) : _i(t, n);
  } else t && mi(e, t);
}, so = (e, t, s) => {
  const { vnode: n, slots: i } = e;
  let r = !0, o = U;
  if (n.shapeFlag & 32) {
    const l = t._;
    l ? s && l === 1 ? r = !1 : bi(i, t, s) : (r = !t.$stable, _i(t, i)), o = t;
  } else t && (mi(e, t), o = { default: 1 });
  if (r)
    for (const l in i)
      !Us(l) && o[l] == null && delete i[l];
}, ce = bo;
function no(e) {
  return io(e);
}
function io(e, t) {
  const s = qt();
  s.__VUE__ = !0;
  const {
    insert: n,
    remove: i,
    patchProp: r,
    createElement: o,
    createText: l,
    createComment: f,
    setText: d,
    setElementText: a,
    parentNode: p,
    nextSibling: S,
    setScopeId: C = Ce,
    insertStaticContent: M
  } = e, F = (c, u, h, b = null, g = null, _ = null, y = void 0, v = null, x = !!u.dynamicChildren) => {
    if (c === u)
      return;
    c && !lt(c, u) && (b = Ot(c), ge(c, g, _, !0), c = null), u.patchFlag === -2 && (x = !1, u.dynamicChildren = null);
    const { type: m, ref: E, shapeFlag: w } = u;
    switch (m) {
      case Xt:
        Z(c, u, h, b);
        break;
      case Qe:
        N(c, u, h, b);
        break;
      case cs:
        c == null && W(u, h, b, y);
        break;
      case ye:
        Et(
          c,
          u,
          h,
          b,
          g,
          _,
          y,
          v,
          x
        );
        break;
      default:
        w & 1 ? G(
          c,
          u,
          h,
          b,
          g,
          _,
          y,
          v,
          x
        ) : w & 6 ? At(
          c,
          u,
          h,
          b,
          g,
          _,
          y,
          v,
          x
        ) : (w & 64 || w & 128) && m.process(
          c,
          u,
          h,
          b,
          g,
          _,
          y,
          v,
          x,
          it
        );
    }
    E != null && g ? dt(E, c && c.ref, _, u || c, !u) : E == null && c && c.ref != null && dt(c.ref, null, _, c, !0);
  }, Z = (c, u, h, b) => {
    if (c == null)
      n(
        u.el = l(u.children),
        h,
        b
      );
    else {
      const g = u.el = c.el;
      u.children !== c.children && d(g, u.children);
    }
  }, N = (c, u, h, b) => {
    c == null ? n(
      u.el = f(u.children || ""),
      h,
      b
    ) : u.el = c.el;
  }, W = (c, u, h, b) => {
    [c.el, c.anchor] = M(
      c.children,
      u,
      h,
      b,
      c.el,
      c.anchor
    );
  }, K = ({ el: c, anchor: u }, h, b) => {
    let g;
    for (; c && c !== u; )
      g = S(c), n(c, h, b), c = g;
    n(u, h, b);
  }, A = ({ el: c, anchor: u }) => {
    let h;
    for (; c && c !== u; )
      h = S(c), i(c), c = h;
    i(u);
  }, G = (c, u, h, b, g, _, y, v, x) => {
    if (u.type === "svg" ? y = "svg" : u.type === "math" && (y = "mathml"), c == null)
      Ie(
        u,
        h,
        b,
        g,
        _,
        y,
        v,
        x
      );
    else {
      const m = c.el && c.el._isVueCE ? c.el : null;
      try {
        m && m._beginPatch(), Tt(
          c,
          u,
          g,
          _,
          y,
          v,
          x
        );
      } finally {
        m && m._endPatch();
      }
    }
  }, Ie = (c, u, h, b, g, _, y, v) => {
    let x, m;
    const { props: E, shapeFlag: w, transition: T, dirs: P } = c;
    if (x = c.el = o(
      c.type,
      _,
      E && E.is,
      E
    ), w & 8 ? a(x, c.children) : w & 16 && Fe(
      c.children,
      x,
      null,
      b,
      g,
      os(c, _),
      y,
      v
    ), P && Be(c, null, b, "created"), pe(x, c, c.scopeId, y, b), E) {
      for (const $ in E)
        $ !== "value" && !ut($) && r(x, $, null, E[$], _, b);
      "value" in E && r(x, "value", null, E.value, _), (m = E.onVnodeBeforeMount) && xe(m, b, c);
    }
    P && Be(c, null, b, "beforeMount");
    const I = ro(g, T);
    I && T.beforeEnter(x), n(x, u, h), ((m = E && E.onVnodeMounted) || I || P) && ce(() => {
      m && xe(m, b, c), I && T.enter(x), P && Be(c, null, b, "mounted");
    }, g);
  }, pe = (c, u, h, b, g) => {
    if (h && C(c, h), b)
      for (let _ = 0; _ < b.length; _++)
        C(c, b[_]);
    if (g) {
      let _ = g.subTree;
      if (u === _ || Ci(_.type) && (_.ssContent === u || _.ssFallback === u)) {
        const y = g.vnode;
        pe(
          c,
          y,
          y.scopeId,
          y.slotScopeIds,
          g.parent
        );
      }
    }
  }, Fe = (c, u, h, b, g, _, y, v, x = 0) => {
    for (let m = x; m < c.length; m++) {
      const E = c[m] = v ? De(c[m]) : we(c[m]);
      F(
        null,
        E,
        u,
        h,
        b,
        g,
        _,
        y,
        v
      );
    }
  }, Tt = (c, u, h, b, g, _, y) => {
    const v = u.el = c.el;
    let { patchFlag: x, dynamicChildren: m, dirs: E } = u;
    x |= c.patchFlag & 16;
    const w = c.props || U, T = u.props || U;
    let P;
    if (h && Ke(h, !1), (P = T.onVnodeBeforeUpdate) && xe(P, h, u, c), E && Be(u, c, h, "beforeUpdate"), h && Ke(h, !0), (w.innerHTML && T.innerHTML == null || w.textContent && T.textContent == null) && a(v, ""), m ? Ve(
      c.dynamicChildren,
      m,
      v,
      h,
      b,
      os(u, g),
      _
    ) : y || L(
      c,
      u,
      v,
      null,
      h,
      b,
      os(u, g),
      _,
      !1
    ), x > 0) {
      if (x & 16)
        st(v, w, T, h, g);
      else if (x & 2 && w.class !== T.class && r(v, "class", null, T.class, g), x & 4 && r(v, "style", w.style, T.style, g), x & 8) {
        const I = u.dynamicProps;
        for (let $ = 0; $ < I.length; $++) {
          const H = I[$], ne = w[H], ie = T[H];
          (ie !== ne || H === "value") && r(v, H, ne, ie, g, h);
        }
      }
      x & 1 && c.children !== u.children && a(v, u.children);
    } else !y && m == null && st(v, w, T, h, g);
    ((P = T.onVnodeUpdated) || E) && ce(() => {
      P && xe(P, h, u, c), E && Be(u, c, h, "updated");
    }, b);
  }, Ve = (c, u, h, b, g, _, y) => {
    for (let v = 0; v < u.length; v++) {
      const x = c[v], m = u[v], E = (
        // oldVNode may be an errored async setup() component inside Suspense
        // which will not have a mounted element
        x.el && // - In the case of a Fragment, we need to provide the actual parent
        // of the Fragment itself so it can move its children.
        (x.type === ye || // - In the case of different nodes, there is going to be a replacement
        // which also requires the correct parent container
        !lt(x, m) || // - In the case of a component, it could contain anything.
        x.shapeFlag & 198) ? p(x.el) : (
          // In other cases, the parent container is not actually used so we
          // just pass the block element here to avoid a DOM parentNode call.
          h
        )
      );
      F(
        x,
        m,
        E,
        null,
        b,
        g,
        _,
        y,
        !0
      );
    }
  }, st = (c, u, h, b, g) => {
    if (u !== h) {
      if (u !== U)
        for (const _ in u)
          !ut(_) && !(_ in h) && r(
            c,
            _,
            u[_],
            null,
            g,
            b
          );
      for (const _ in h) {
        if (ut(_)) continue;
        const y = h[_], v = u[_];
        y !== v && _ !== "value" && r(c, _, v, y, g, b);
      }
      "value" in h && r(c, "value", u.value, h.value, g);
    }
  }, Et = (c, u, h, b, g, _, y, v, x) => {
    const m = u.el = c ? c.el : l(""), E = u.anchor = c ? c.anchor : l("");
    let { patchFlag: w, dynamicChildren: T, slotScopeIds: P } = u;
    P && (v = v ? v.concat(P) : P), c == null ? (n(m, h, b), n(E, h, b), Fe(
      // #10007
      // such fragment like `<></>` will be compiled into
      // a fragment which doesn't have a children.
      // In this case fallback to an empty array
      u.children || [],
      h,
      E,
      g,
      _,
      y,
      v,
      x
    )) : w > 0 && w & 64 && T && // #2715 the previous fragment could've been a BAILed one as a result
    // of renderSlot() with no valid children
    c.dynamicChildren ? (Ve(
      c.dynamicChildren,
      T,
      h,
      g,
      _,
      y,
      v
    ), // #2080 if the stable fragment has a key, it's a <template v-for> that may
    //  get moved around. Make sure all root level vnodes inherit el.
    // #2134 or if it's a component root, it may also get moved around
    // as the component is being moved.
    (u.key != null || g && u === g.subTree) && xi(
      c,
      u,
      !0
      /* shallow */
    )) : L(
      c,
      u,
      h,
      E,
      g,
      _,
      y,
      v,
      x
    );
  }, At = (c, u, h, b, g, _, y, v, x) => {
    u.slotScopeIds = v, c == null ? u.shapeFlag & 512 ? g.ctx.activate(
      u,
      h,
      b,
      y,
      x
    ) : Zt(
      u,
      h,
      b,
      g,
      _,
      y,
      x
    ) : qs(c, u, x);
  }, Zt = (c, u, h, b, g, _, y) => {
    const v = c.component = Ao(
      c,
      b,
      g
    );
    if (ri(c) && (v.ctx.renderer = it), Oo(v, !1, y), v.asyncDep) {
      if (g && g.registerDep(v, Q, y), !c.el) {
        const x = v.subTree = Le(Qe);
        N(null, x, u, h), c.placeholder = x.el;
      }
    } else
      Q(
        v,
        c,
        u,
        h,
        g,
        _,
        y
      );
  }, qs = (c, u, h) => {
    const b = u.component = c.component;
    if (_o(c, u, h))
      if (b.asyncDep && !b.asyncResolved) {
        B(b, u, h);
        return;
      } else
        b.next = u, b.update();
    else
      u.el = c.el, b.vnode = u;
  }, Q = (c, u, h, b, g, _, y) => {
    const v = () => {
      if (c.isMounted) {
        let { next: w, bu: T, u: P, parent: I, vnode: $ } = c;
        {
          const me = vi(c);
          if (me) {
            w && (w.el = $.el, B(c, w, y)), me.asyncDep.then(() => {
              c.isUnmounted || v();
            });
            return;
          }
        }
        let H = w, ne;
        Ke(c, !1), w ? (w.el = $.el, B(c, w, y)) : w = $, T && ts(T), (ne = w.props && w.props.onVnodeBeforeUpdate) && xe(ne, I, w, $), Ke(c, !0);
        const ie = an(c), _e = c.subTree;
        c.subTree = ie, F(
          _e,
          ie,
          // parent may have changed if it's in a teleport
          p(_e.el),
          // anchor may have changed if it's in a fragment
          Ot(_e),
          c,
          g,
          _
        ), w.el = ie.el, H === null && mo(c, ie.el), P && ce(P, g), (ne = w.props && w.props.onVnodeUpdated) && ce(
          () => xe(ne, I, w, $),
          g
        );
      } else {
        let w;
        const { el: T, props: P } = u, { bm: I, m: $, parent: H, root: ne, type: ie } = c, _e = pt(u);
        Ke(c, !1), I && ts(I), !_e && (w = P && P.onVnodeBeforeMount) && xe(w, H, u), Ke(c, !0);
        {
          ne.ce && // @ts-expect-error _def is private
          ne.ce._def.shadowRoot !== !1 && ne.ce._injectChildStyle(ie);
          const me = c.subTree = an(c);
          F(
            null,
            me,
            h,
            b,
            c,
            g,
            _
          ), u.el = me.el;
        }
        if ($ && ce($, g), !_e && (w = P && P.onVnodeMounted)) {
          const me = u;
          ce(
            () => xe(w, H, me),
            g
          );
        }
        (u.shapeFlag & 256 || H && pt(H.vnode) && H.vnode.shapeFlag & 256) && c.a && ce(c.a, g), c.isMounted = !0, u = h = b = null;
      }
    };
    c.scope.on();
    const x = c.effect = new Dn(v);
    c.scope.off();
    const m = c.update = x.run.bind(x), E = c.job = x.runIfDirty.bind(x);
    E.i = c, E.id = c.uid, x.scheduler = () => Ls(E), Ke(c, !0), m();
  }, B = (c, u, h) => {
    u.component = c;
    const b = c.vnode.props;
    c.vnode = u, c.next = null, Zr(c, u.props, b, h), so(c, u.children, h), Oe(), sn(c), Re();
  }, L = (c, u, h, b, g, _, y, v, x = !1) => {
    const m = c && c.children, E = c ? c.shapeFlag : 0, w = u.children, { patchFlag: T, shapeFlag: P } = u;
    if (T > 0) {
      if (T & 128) {
        Pt(
          m,
          w,
          h,
          b,
          g,
          _,
          y,
          v,
          x
        );
        return;
      } else if (T & 256) {
        Ue(
          m,
          w,
          h,
          b,
          g,
          _,
          y,
          v,
          x
        );
        return;
      }
    }
    P & 8 ? (E & 16 && nt(m, g, _), w !== m && a(h, w)) : E & 16 ? P & 16 ? Pt(
      m,
      w,
      h,
      b,
      g,
      _,
      y,
      v,
      x
    ) : nt(m, g, _, !0) : (E & 8 && a(h, ""), P & 16 && Fe(
      w,
      h,
      b,
      g,
      _,
      y,
      v,
      x
    ));
  }, Ue = (c, u, h, b, g, _, y, v, x) => {
    c = c || Ye, u = u || Ye;
    const m = c.length, E = u.length, w = Math.min(m, E);
    let T;
    for (T = 0; T < w; T++) {
      const P = u[T] = x ? De(u[T]) : we(u[T]);
      F(
        c[T],
        P,
        h,
        null,
        g,
        _,
        y,
        v,
        x
      );
    }
    m > E ? nt(
      c,
      g,
      _,
      !0,
      !1,
      w
    ) : Fe(
      u,
      h,
      b,
      g,
      _,
      y,
      v,
      x,
      w
    );
  }, Pt = (c, u, h, b, g, _, y, v, x) => {
    let m = 0;
    const E = u.length;
    let w = c.length - 1, T = E - 1;
    for (; m <= w && m <= T; ) {
      const P = c[m], I = u[m] = x ? De(u[m]) : we(u[m]);
      if (lt(P, I))
        F(
          P,
          I,
          h,
          null,
          g,
          _,
          y,
          v,
          x
        );
      else
        break;
      m++;
    }
    for (; m <= w && m <= T; ) {
      const P = c[w], I = u[T] = x ? De(u[T]) : we(u[T]);
      if (lt(P, I))
        F(
          P,
          I,
          h,
          null,
          g,
          _,
          y,
          v,
          x
        );
      else
        break;
      w--, T--;
    }
    if (m > w) {
      if (m <= T) {
        const P = T + 1, I = P < E ? u[P].el : b;
        for (; m <= T; )
          F(
            null,
            u[m] = x ? De(u[m]) : we(u[m]),
            h,
            I,
            g,
            _,
            y,
            v,
            x
          ), m++;
      }
    } else if (m > T)
      for (; m <= w; )
        ge(c[m], g, _, !0), m++;
    else {
      const P = m, I = m, $ = /* @__PURE__ */ new Map();
      for (m = I; m <= T; m++) {
        const le = u[m] = x ? De(u[m]) : we(u[m]);
        le.key != null && $.set(le.key, m);
      }
      let H, ne = 0;
      const ie = T - I + 1;
      let _e = !1, me = 0;
      const rt = new Array(ie);
      for (m = 0; m < ie; m++) rt[m] = 0;
      for (m = P; m <= w; m++) {
        const le = c[m];
        if (ne >= ie) {
          ge(le, g, _, !0);
          continue;
        }
        let be;
        if (le.key != null)
          be = $.get(le.key);
        else
          for (H = I; H <= T; H++)
            if (rt[H - I] === 0 && lt(le, u[H])) {
              be = H;
              break;
            }
        be === void 0 ? ge(le, g, _, !0) : (rt[be - I] = m + 1, be >= me ? me = be : _e = !0, F(
          le,
          u[be],
          h,
          null,
          g,
          _,
          y,
          v,
          x
        ), ne++);
      }
      const Ys = _e ? oo(rt) : Ye;
      for (H = Ys.length - 1, m = ie - 1; m >= 0; m--) {
        const le = I + m, be = u[le], Js = u[le + 1], Xs = le + 1 < E ? (
          // #13559, fallback to el placeholder for unresolved async component
          Js.el || Js.placeholder
        ) : b;
        rt[m] === 0 ? F(
          null,
          be,
          h,
          Xs,
          g,
          _,
          y,
          v,
          x
        ) : _e && (H < 0 || m !== Ys[H] ? We(be, h, Xs, 2) : H--);
      }
    }
  }, We = (c, u, h, b, g = null) => {
    const { el: _, type: y, transition: v, children: x, shapeFlag: m } = c;
    if (m & 6) {
      We(c.component.subTree, u, h, b);
      return;
    }
    if (m & 128) {
      c.suspense.move(u, h, b);
      return;
    }
    if (m & 64) {
      y.move(c, u, h, it);
      return;
    }
    if (y === ye) {
      n(_, u, h);
      for (let w = 0; w < x.length; w++)
        We(x[w], u, h, b);
      n(c.anchor, u, h);
      return;
    }
    if (y === cs) {
      K(c, u, h);
      return;
    }
    if (b !== 2 && m & 1 && v)
      if (b === 0)
        v.beforeEnter(_), n(_, u, h), ce(() => v.enter(_), g);
      else {
        const { leave: w, delayLeave: T, afterLeave: P } = v, I = () => {
          c.ctx.isUnmounted ? i(_) : n(_, u, h);
        }, $ = () => {
          _._isLeaving && _[Pr](
            !0
            /* cancelled */
          ), w(_, () => {
            I(), P && P();
          });
        };
        T ? T(_, I, $) : $();
      }
    else
      n(_, u, h);
  }, ge = (c, u, h, b = !1, g = !1) => {
    const {
      type: _,
      props: y,
      ref: v,
      children: x,
      dynamicChildren: m,
      shapeFlag: E,
      patchFlag: w,
      dirs: T,
      cacheIndex: P
    } = c;
    if (w === -2 && (g = !1), v != null && (Oe(), dt(v, null, h, c, !0), Re()), P != null && (u.renderCache[P] = void 0), E & 256) {
      u.ctx.deactivate(c);
      return;
    }
    const I = E & 1 && T, $ = !pt(c);
    let H;
    if ($ && (H = y && y.onVnodeBeforeUnmount) && xe(H, u, c), E & 6)
      Ii(c.component, h, b);
    else {
      if (E & 128) {
        c.suspense.unmount(h, b);
        return;
      }
      I && Be(c, null, u, "beforeUnmount"), E & 64 ? c.type.remove(
        c,
        u,
        h,
        it,
        b
      ) : m && // #5154
      // when v-once is used inside a block, setBlockTracking(-1) marks the
      // parent block with hasOnce: true
      // so that it doesn't take the fast path during unmount - otherwise
      // components nested in v-once are never unmounted.
      !m.hasOnce && // #1153: fast path should not be taken for non-stable (v-for) fragments
      (_ !== ye || w > 0 && w & 64) ? nt(
        m,
        u,
        h,
        !1,
        !0
      ) : (_ === ye && w & 384 || !g && E & 16) && nt(x, u, h), b && zs(c);
    }
    ($ && (H = y && y.onVnodeUnmounted) || I) && ce(() => {
      H && xe(H, u, c), I && Be(c, null, u, "unmounted");
    }, h);
  }, zs = (c) => {
    const { type: u, el: h, anchor: b, transition: g } = c;
    if (u === ye) {
      Mi(h, b);
      return;
    }
    if (u === cs) {
      A(c);
      return;
    }
    const _ = () => {
      i(h), g && !g.persisted && g.afterLeave && g.afterLeave();
    };
    if (c.shapeFlag & 1 && g && !g.persisted) {
      const { leave: y, delayLeave: v } = g, x = () => y(h, _);
      v ? v(c.el, _, x) : x();
    } else
      _();
  }, Mi = (c, u) => {
    let h;
    for (; c !== u; )
      h = S(c), i(c), c = h;
    i(u);
  }, Ii = (c, u, h) => {
    const { bum: b, scope: g, job: _, subTree: y, um: v, m: x, a: m } = c;
    un(x), un(m), b && ts(b), g.stop(), _ && (_.flags |= 8, ge(y, c, u, h)), v && ce(v, u), ce(() => {
      c.isUnmounted = !0;
    }, u);
  }, nt = (c, u, h, b = !1, g = !1, _ = 0) => {
    for (let y = _; y < c.length; y++)
      ge(c[y], u, h, b, g);
  }, Ot = (c) => {
    if (c.shapeFlag & 6)
      return Ot(c.component.subTree);
    if (c.shapeFlag & 128)
      return c.suspense.next();
    const u = S(c.anchor || c.el), h = u && u[Er];
    return h ? S(h) : u;
  };
  let Qt = !1;
  const Gs = (c, u, h) => {
    c == null ? u._vnode && ge(u._vnode, null, null, !0) : F(
      u._vnode || null,
      c,
      u,
      null,
      null,
      null,
      h
    ), u._vnode = c, Qt || (Qt = !0, sn(), ei(), Qt = !1);
  }, it = {
    p: F,
    um: ge,
    m: We,
    r: zs,
    mt: Zt,
    mc: Fe,
    pc: L,
    pbc: Ve,
    n: Ot,
    o: e
  };
  return {
    render: Gs,
    hydrate: void 0,
    createApp: Yr(Gs)
  };
}
function os({ type: e, props: t }, s) {
  return s === "svg" && e === "foreignObject" || s === "mathml" && e === "annotation-xml" && t && t.encoding && t.encoding.includes("html") ? void 0 : s;
}
function Ke({ effect: e, job: t }, s) {
  s ? (e.flags |= 32, t.flags |= 4) : (e.flags &= -33, t.flags &= -5);
}
function ro(e, t) {
  return (!e || e && !e.pendingBranch) && t && !t.persisted;
}
function xi(e, t, s = !1) {
  const n = e.children, i = t.children;
  if (O(n) && O(i))
    for (let r = 0; r < n.length; r++) {
      const o = n[r];
      let l = i[r];
      l.shapeFlag & 1 && !l.dynamicChildren && ((l.patchFlag <= 0 || l.patchFlag === 32) && (l = i[r] = De(i[r]), l.el = o.el), !s && l.patchFlag !== -2 && xi(o, l)), l.type === Xt && // avoid cached text nodes retaining detached dom nodes
      l.patchFlag !== -1 && (l.el = o.el), l.type === Qe && !l.el && (l.el = o.el);
    }
}
function oo(e) {
  const t = e.slice(), s = [0];
  let n, i, r, o, l;
  const f = e.length;
  for (n = 0; n < f; n++) {
    const d = e[n];
    if (d !== 0) {
      if (i = s[s.length - 1], e[i] < d) {
        t[n] = i, s.push(n);
        continue;
      }
      for (r = 0, o = s.length - 1; r < o; )
        l = r + o >> 1, e[s[l]] < d ? r = l + 1 : o = l;
      d < e[s[r]] && (r > 0 && (t[n] = s[r - 1]), s[r] = n);
    }
  }
  for (r = s.length, o = s[r - 1]; r-- > 0; )
    s[r] = o, o = t[o];
  return s;
}
function vi(e) {
  const t = e.subTree.component;
  if (t)
    return t.asyncDep && !t.asyncResolved ? t : vi(t);
}
function un(e) {
  if (e)
    for (let t = 0; t < e.length; t++)
      e[t].flags |= 8;
}
const lo = Symbol.for("v-scx"), co = () => Ft(lo);
function ls(e, t, s) {
  return yi(e, t, s);
}
function yi(e, t, s = U) {
  const { immediate: n, deep: i, flush: r, once: o } = s, l = q({}, s), f = t && n || !t && r !== "post";
  let d;
  if (wt) {
    if (r === "sync") {
      const C = co();
      d = C.__watcherHandles || (C.__watcherHandles = []);
    } else if (!f) {
      const C = () => {
      };
      return C.stop = Ce, C.resume = Ce, C.pause = Ce, C;
    }
  }
  const a = se;
  l.call = (C, M, F) => Te(C, a, M, F);
  let p = !1;
  r === "post" ? l.scheduler = (C) => {
    ce(C, a && a.suspense);
  } : r !== "sync" && (p = !0, l.scheduler = (C, M) => {
    M ? C() : Ls(C);
  }), l.augmentJob = (C) => {
    t && (C.flags |= 4), p && (C.flags |= 2, a && (C.id = a.uid, C.i = a));
  };
  const S = yr(e, t, l);
  return wt && (d ? d.push(S) : f && S()), S;
}
function fo(e, t, s) {
  const n = this.proxy, i = z(e) ? e.includes(".") ? wi(n, e) : () => n[e] : e.bind(n, n);
  let r;
  R(t) ? r = t : (r = t.handler, s = t);
  const o = Ct(this), l = yi(i, r.bind(n), s);
  return o(), l;
}
function wi(e, t) {
  const s = t.split(".");
  return () => {
    let n = e;
    for (let i = 0; i < s.length && n; i++)
      n = n[s[i]];
    return n;
  };
}
const uo = (e, t) => t === "modelValue" || t === "model-value" ? e.modelModifiers : e[`${t}Modifiers`] || e[`${he(t)}Modifiers`] || e[`${ue(t)}Modifiers`];
function ao(e, t, ...s) {
  if (e.isUnmounted) return;
  const n = e.vnode.props || U;
  let i = s;
  const r = t.startsWith("update:"), o = r && uo(n, t.slice(7));
  o && (o.trim && (i = s.map((a) => z(a) ? a.trim() : a)), o.number && (i = s.map($i)));
  let l, f = n[l = es(t)] || // also try camelCase event handler (#2249)
  n[l = es(he(t))];
  !f && r && (f = n[l = es(ue(t))]), f && Te(
    f,
    e,
    6,
    i
  );
  const d = n[l + "Once"];
  if (d) {
    if (!e.emitted)
      e.emitted = {};
    else if (e.emitted[l])
      return;
    e.emitted[l] = !0, Te(
      d,
      e,
      6,
      i
    );
  }
}
const ho = /* @__PURE__ */ new WeakMap();
function Si(e, t, s = !1) {
  const n = s ? ho : t.emitsCache, i = n.get(e);
  if (i !== void 0)
    return i;
  const r = e.emits;
  let o = {}, l = !1;
  if (!R(e)) {
    const f = (d) => {
      const a = Si(d, t, !0);
      a && (l = !0, q(o, a));
    };
    !s && t.mixins.length && t.mixins.forEach(f), e.extends && f(e.extends), e.mixins && e.mixins.forEach(f);
  }
  return !r && !l ? (k(e) && n.set(e, null), null) : (O(r) ? r.forEach((f) => o[f] = null) : q(o, r), k(e) && n.set(e, o), o);
}
function Jt(e, t) {
  return !e || !Bt(t) ? !1 : (t = t.slice(2).replace(/Once$/, ""), D(e, t[0].toLowerCase() + t.slice(1)) || D(e, ue(t)) || D(e, t));
}
function an(e) {
  const {
    type: t,
    vnode: s,
    proxy: n,
    withProxy: i,
    propsOptions: [r],
    slots: o,
    attrs: l,
    emit: f,
    render: d,
    renderCache: a,
    props: p,
    data: S,
    setupState: C,
    ctx: M,
    inheritAttrs: F
  } = e, Z = $t(e);
  let N, W;
  try {
    if (s.shapeFlag & 4) {
      const A = i || n, G = A;
      N = we(
        d.call(
          G,
          A,
          a,
          p,
          C,
          S,
          M
        )
      ), W = l;
    } else {
      const A = t;
      N = we(
        A.length > 1 ? A(
          p,
          { attrs: l, slots: o, emit: f }
        ) : A(
          p,
          null
        )
      ), W = t.props ? l : po(l);
    }
  } catch (A) {
    _t.length = 0, Gt(A, e, 1), N = Le(Qe);
  }
  let K = N;
  if (W && F !== !1) {
    const A = Object.keys(W), { shapeFlag: G } = K;
    A.length && G & 7 && (r && A.some(Ts) && (W = go(
      W,
      r
    )), K = et(K, W, !1, !0));
  }
  return s.dirs && (K = et(K, null, !1, !0), K.dirs = K.dirs ? K.dirs.concat(s.dirs) : s.dirs), s.transition && $s(K, s.transition), N = K, $t(Z), N;
}
const po = (e) => {
  let t;
  for (const s in e)
    (s === "class" || s === "style" || Bt(s)) && ((t || (t = {}))[s] = e[s]);
  return t;
}, go = (e, t) => {
  const s = {};
  for (const n in e)
    (!Ts(n) || !(n.slice(9) in t)) && (s[n] = e[n]);
  return s;
};
function _o(e, t, s) {
  const { props: n, children: i, component: r } = e, { props: o, children: l, patchFlag: f } = t, d = r.emitsOptions;
  if (t.dirs || t.transition)
    return !0;
  if (s && f >= 0) {
    if (f & 1024)
      return !0;
    if (f & 16)
      return n ? hn(n, o, d) : !!o;
    if (f & 8) {
      const a = t.dynamicProps;
      for (let p = 0; p < a.length; p++) {
        const S = a[p];
        if (o[S] !== n[S] && !Jt(d, S))
          return !0;
      }
    }
  } else
    return (i || l) && (!l || !l.$stable) ? !0 : n === o ? !1 : n ? o ? hn(n, o, d) : !0 : !!o;
  return !1;
}
function hn(e, t, s) {
  const n = Object.keys(t);
  if (n.length !== Object.keys(e).length)
    return !0;
  for (let i = 0; i < n.length; i++) {
    const r = n[i];
    if (t[r] !== e[r] && !Jt(s, r))
      return !0;
  }
  return !1;
}
function mo({ vnode: e, parent: t }, s) {
  for (; t; ) {
    const n = t.subTree;
    if (n.suspense && n.suspense.activeBranch === e && (n.el = e.el), n === e)
      (e = t.vnode).el = s, t = t.parent;
    else
      break;
  }
}
const Ci = (e) => e.__isSuspense;
function bo(e, t) {
  t && t.pendingBranch ? O(e) ? t.effects.push(...e) : t.effects.push(e) : Cr(e);
}
const ye = Symbol.for("v-fgt"), Xt = Symbol.for("v-txt"), Qe = Symbol.for("v-cmt"), cs = Symbol.for("v-stc"), _t = [];
let fe = null;
function fs(e = !1) {
  _t.push(fe = e ? null : []);
}
function xo() {
  _t.pop(), fe = _t[_t.length - 1] || null;
}
let yt = 1;
function dn(e, t = !1) {
  yt += e, e < 0 && fe && t && (fe.hasOnce = !0);
}
function vo(e) {
  return e.dynamicChildren = yt > 0 ? fe || Ye : null, xo(), yt > 0 && fe && fe.push(e), e;
}
function us(e, t, s, n, i, r) {
  return vo(
    re(
      e,
      t,
      s,
      n,
      i,
      r,
      !0
    )
  );
}
function Ti(e) {
  return e ? e.__v_isVNode === !0 : !1;
}
function lt(e, t) {
  return e.type === t.type && e.key === t.key;
}
const Ei = ({ key: e }) => e ?? null, Nt = ({
  ref: e,
  ref_key: t,
  ref_for: s
}) => (typeof e == "number" && (e = "" + e), e != null ? z(e) || X(e) || R(e) ? { i: Se, r: e, k: t, f: !!s } : e : null);
function re(e, t = null, s = null, n = 0, i = null, r = e === ye ? 0 : 1, o = !1, l = !1) {
  const f = {
    __v_isVNode: !0,
    __v_skip: !0,
    type: e,
    props: t,
    key: t && Ei(t),
    ref: t && Nt(t),
    scopeId: si,
    slotScopeIds: null,
    children: s,
    component: null,
    suspense: null,
    ssContent: null,
    ssFallback: null,
    dirs: null,
    transition: null,
    el: null,
    anchor: null,
    target: null,
    targetStart: null,
    targetAnchor: null,
    staticCount: 0,
    shapeFlag: r,
    patchFlag: n,
    dynamicProps: i,
    dynamicChildren: null,
    appContext: null,
    ctx: Se
  };
  return l ? (Bs(f, s), r & 128 && e.normalize(f)) : s && (f.shapeFlag |= z(s) ? 8 : 16), yt > 0 && // avoid a block node from tracking itself
  !o && // has current parent block
  fe && // presence of a patch flag indicates this node needs patching on updates.
  // component nodes also should always be patched, because even if the
  // component doesn't need to update, it needs to persist the instance on to
  // the next vnode so that it can be properly unmounted later.
  (f.patchFlag > 0 || r & 6) && // the EVENTS flag is only for hydration and if it is the only flag, the
  // vnode should not be considered dynamic due to handler caching.
  f.patchFlag !== 32 && fe.push(f), f;
}
const Le = yo;
function yo(e, t = null, s = null, n = 0, i = null, r = !1) {
  if ((!e || e === Vr) && (e = Qe), Ti(e)) {
    const l = et(
      e,
      t,
      !0
      /* mergeRef: true */
    );
    return s && Bs(l, s), yt > 0 && !r && fe && (l.shapeFlag & 6 ? fe[fe.indexOf(e)] = l : fe.push(l)), l.patchFlag = -2, l;
  }
  if (Fo(e) && (e = e.__vccOpts), t) {
    t = wo(t);
    let { class: l, style: f } = t;
    l && !z(l) && (t.class = mt(l)), k(f) && (Hs(f) && !O(f) && (f = q({}, f)), t.style = Os(f));
  }
  const o = z(e) ? 1 : Ci(e) ? 128 : Ar(e) ? 64 : k(e) ? 4 : R(e) ? 2 : 0;
  return re(
    e,
    t,
    s,
    n,
    i,
    o,
    r,
    !0
  );
}
function wo(e) {
  return e ? Hs(e) || di(e) ? q({}, e) : e : null;
}
function et(e, t, s = !1, n = !1) {
  const { props: i, ref: r, patchFlag: o, children: l, transition: f } = e, d = t ? Co(i || {}, t) : i, a = {
    __v_isVNode: !0,
    __v_skip: !0,
    type: e.type,
    props: d,
    key: d && Ei(d),
    ref: t && t.ref ? (
      // #2078 in the case of <component :is="vnode" ref="extra"/>
      // if the vnode itself already has a ref, cloneVNode will need to merge
      // the refs so the single vnode can be set on multiple refs
      s && r ? O(r) ? r.concat(Nt(t)) : [r, Nt(t)] : Nt(t)
    ) : r,
    scopeId: e.scopeId,
    slotScopeIds: e.slotScopeIds,
    children: l,
    target: e.target,
    targetStart: e.targetStart,
    targetAnchor: e.targetAnchor,
    staticCount: e.staticCount,
    shapeFlag: e.shapeFlag,
    // if the vnode is cloned with extra props, we can no longer assume its
    // existing patch flag to be reliable and need to add the FULL_PROPS flag.
    // note: preserve flag for fragments since they use the flag for children
    // fast paths only.
    patchFlag: t && e.type !== ye ? o === -1 ? 16 : o | 16 : o,
    dynamicProps: e.dynamicProps,
    dynamicChildren: e.dynamicChildren,
    appContext: e.appContext,
    dirs: e.dirs,
    transition: f,
    // These should technically only be non-null on mounted VNodes. However,
    // they *should* be copied for kept-alive vnodes. So we just always copy
    // them since them being non-null during a mount doesn't affect the logic as
    // they will simply be overwritten.
    component: e.component,
    suspense: e.suspense,
    ssContent: e.ssContent && et(e.ssContent),
    ssFallback: e.ssFallback && et(e.ssFallback),
    placeholder: e.placeholder,
    el: e.el,
    anchor: e.anchor,
    ctx: e.ctx,
    ce: e.ce
  };
  return f && n && $s(
    a,
    f.clone(a)
  ), a;
}
function So(e = " ", t = 0) {
  return Le(Xt, null, e, t);
}
function we(e) {
  return e == null || typeof e == "boolean" ? Le(Qe) : O(e) ? Le(
    ye,
    null,
    // #3666, avoid reference pollution when reusing vnode
    e.slice()
  ) : Ti(e) ? De(e) : Le(Xt, null, String(e));
}
function De(e) {
  return e.el === null && e.patchFlag !== -1 || e.memo ? e : et(e);
}
function Bs(e, t) {
  let s = 0;
  const { shapeFlag: n } = e;
  if (t == null)
    t = null;
  else if (O(t))
    s = 16;
  else if (typeof t == "object")
    if (n & 65) {
      const i = t.default;
      i && (i._c && (i._d = !1), Bs(e, i()), i._c && (i._d = !0));
      return;
    } else {
      s = 32;
      const i = t._;
      !i && !di(t) ? t._ctx = Se : i === 3 && Se && (Se.slots._ === 1 ? t._ = 1 : (t._ = 2, e.patchFlag |= 1024));
    }
  else R(t) ? (t = { default: t, _ctx: Se }, s = 32) : (t = String(t), n & 64 ? (s = 16, t = [So(t)]) : s = 8);
  e.children = t, e.shapeFlag |= s;
}
function Co(...e) {
  const t = {};
  for (let s = 0; s < e.length; s++) {
    const n = e[s];
    for (const i in n)
      if (i === "class")
        t.class !== n.class && (t.class = mt([t.class, n.class]));
      else if (i === "style")
        t.style = Os([t.style, n.style]);
      else if (Bt(i)) {
        const r = t[i], o = n[i];
        o && r !== o && !(O(r) && r.includes(o)) && (t[i] = r ? [].concat(r, o) : o);
      } else i !== "" && (t[i] = n[i]);
  }
  return t;
}
function xe(e, t, s, n = null) {
  Te(e, t, 7, [
    s,
    n
  ]);
}
const To = ui();
let Eo = 0;
function Ao(e, t, s) {
  const n = e.type, i = (t ? t.appContext : e.appContext) || To, r = {
    uid: Eo++,
    vnode: e,
    type: n,
    parent: t,
    appContext: i,
    root: null,
    // to be immediately set
    next: null,
    subTree: null,
    // will be set synchronously right after creation
    effect: null,
    update: null,
    // will be set synchronously right after creation
    job: null,
    scope: new qi(
      !0
      /* detached */
    ),
    render: null,
    proxy: null,
    exposed: null,
    exposeProxy: null,
    withProxy: null,
    provides: t ? t.provides : Object.create(i.provides),
    ids: t ? t.ids : ["", 0, 0],
    accessCache: null,
    renderCache: [],
    // local resolved assets
    components: null,
    directives: null,
    // resolved props and emits options
    propsOptions: gi(n, i),
    emitsOptions: Si(n, i),
    // emit
    emit: null,
    // to be set immediately
    emitted: null,
    // props default value
    propsDefaults: U,
    // inheritAttrs
    inheritAttrs: n.inheritAttrs,
    // state
    ctx: U,
    data: U,
    props: U,
    attrs: U,
    slots: U,
    refs: U,
    setupState: U,
    setupContext: null,
    // suspense related
    suspense: s,
    suspenseId: s ? s.pendingId : 0,
    asyncDep: null,
    asyncResolved: !1,
    // lifecycle hooks
    // not using enums here because it results in computed properties
    isMounted: !1,
    isUnmounted: !1,
    isDeactivated: !1,
    bc: null,
    c: null,
    bm: null,
    m: null,
    bu: null,
    u: null,
    um: null,
    bum: null,
    da: null,
    a: null,
    rtg: null,
    rtc: null,
    ec: null,
    sp: null
  };
  return r.ctx = { _: r }, r.root = t ? t.root : r, r.emit = ao.bind(null, r), e.ce && e.ce(r), r;
}
let se = null;
const Po = () => se || Se;
let Wt, ws;
{
  const e = qt(), t = (s, n) => {
    let i;
    return (i = e[s]) || (i = e[s] = []), i.push(n), (r) => {
      i.length > 1 ? i.forEach((o) => o(r)) : i[0](r);
    };
  };
  Wt = t(
    "__VUE_INSTANCE_SETTERS__",
    (s) => se = s
  ), ws = t(
    "__VUE_SSR_SETTERS__",
    (s) => wt = s
  );
}
const Ct = (e) => {
  const t = se;
  return Wt(e), e.scope.on(), () => {
    e.scope.off(), Wt(t);
  };
}, pn = () => {
  se && se.scope.off(), Wt(null);
};
function Ai(e) {
  return e.vnode.shapeFlag & 4;
}
let wt = !1;
function Oo(e, t = !1, s = !1) {
  t && ws(t);
  const { props: n, children: i } = e.vnode, r = Ai(e);
  Xr(e, n, r, t), to(e, i, s || t);
  const o = r ? Ro(e, t) : void 0;
  return t && ws(!1), o;
}
function Ro(e, t) {
  const s = e.type;
  e.accessCache = /* @__PURE__ */ Object.create(null), e.proxy = new Proxy(e.ctx, Wr);
  const { setup: n } = s;
  if (n) {
    Oe();
    const i = e.setupContext = n.length > 1 ? Io(e) : null, r = Ct(e), o = St(
      n,
      e,
      0,
      [
        e.props,
        i
      ]
    ), l = Mn(o);
    if (Re(), r(), (l || e.sp) && !pt(e) && ii(e), l) {
      if (o.then(pn, pn), t)
        return o.then((f) => {
          gn(e, f);
        }).catch((f) => {
          Gt(f, e, 0);
        });
      e.asyncDep = o;
    } else
      gn(e, o);
  } else
    Pi(e);
}
function gn(e, t, s) {
  R(t) ? e.type.__ssrInlineRender ? e.ssrRender = t : e.render = t : k(t) && (e.setupState = Jn(t)), Pi(e);
}
function Pi(e, t, s) {
  const n = e.type;
  e.render || (e.render = n.render || Ce);
  {
    const i = Ct(e);
    Oe();
    try {
      Br(e);
    } finally {
      Re(), i();
    }
  }
}
const Mo = {
  get(e, t) {
    return J(e, "get", ""), e[t];
  }
};
function Io(e) {
  const t = (s) => {
    e.exposed = s || {};
  };
  return {
    attrs: new Proxy(e.attrs, Mo),
    slots: e.slots,
    emit: e.emit,
    expose: t
  };
}
function Ks(e) {
  return e.exposed ? e.exposeProxy || (e.exposeProxy = new Proxy(Jn(dr(e.exposed)), {
    get(t, s) {
      if (s in t)
        return t[s];
      if (s in gt)
        return gt[s](e);
    },
    has(t, s) {
      return s in t || s in gt;
    }
  })) : e.proxy;
}
function Fo(e) {
  return R(e) && "__vccOpts" in e;
}
const No = (e, t) => xr(e, t, wt), Do = "3.5.24";
/**
* @vue/runtime-dom v3.5.24
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let Ss;
const _n = typeof window < "u" && window.trustedTypes;
if (_n)
  try {
    Ss = /* @__PURE__ */ _n.createPolicy("vue", {
      createHTML: (e) => e
    });
  } catch {
  }
const Oi = Ss ? (e) => Ss.createHTML(e) : (e) => e, jo = "http://www.w3.org/2000/svg", Ho = "http://www.w3.org/1998/Math/MathML", Ae = typeof document < "u" ? document : null, mn = Ae && /* @__PURE__ */ Ae.createElement("template"), Lo = {
  insert: (e, t, s) => {
    t.insertBefore(e, s || null);
  },
  remove: (e) => {
    const t = e.parentNode;
    t && t.removeChild(e);
  },
  createElement: (e, t, s, n) => {
    const i = t === "svg" ? Ae.createElementNS(jo, e) : t === "mathml" ? Ae.createElementNS(Ho, e) : s ? Ae.createElement(e, { is: s }) : Ae.createElement(e);
    return e === "select" && n && n.multiple != null && i.setAttribute("multiple", n.multiple), i;
  },
  createText: (e) => Ae.createTextNode(e),
  createComment: (e) => Ae.createComment(e),
  setText: (e, t) => {
    e.nodeValue = t;
  },
  setElementText: (e, t) => {
    e.textContent = t;
  },
  parentNode: (e) => e.parentNode,
  nextSibling: (e) => e.nextSibling,
  querySelector: (e) => Ae.querySelector(e),
  setScopeId(e, t) {
    e.setAttribute(t, "");
  },
  // __UNSAFE__
  // Reason: innerHTML.
  // Static content here can only come from compiled templates.
  // As long as the user only uses trusted templates, this is safe.
  insertStaticContent(e, t, s, n, i, r) {
    const o = s ? s.previousSibling : t.lastChild;
    if (i && (i === r || i.nextSibling))
      for (; t.insertBefore(i.cloneNode(!0), s), !(i === r || !(i = i.nextSibling)); )
        ;
    else {
      mn.innerHTML = Oi(
        n === "svg" ? `<svg>${e}</svg>` : n === "mathml" ? `<math>${e}</math>` : e
      );
      const l = mn.content;
      if (n === "svg" || n === "mathml") {
        const f = l.firstChild;
        for (; f.firstChild; )
          l.appendChild(f.firstChild);
        l.removeChild(f);
      }
      t.insertBefore(l, s);
    }
    return [
      // first
      o ? o.nextSibling : t.firstChild,
      // last
      s ? s.previousSibling : t.lastChild
    ];
  }
}, $o = Symbol("_vtc");
function Vo(e, t, s) {
  const n = e[$o];
  n && (t = (t ? [t, ...n] : [...n]).join(" ")), t == null ? e.removeAttribute("class") : s ? e.setAttribute("class", t) : e.className = t;
}
const bn = Symbol("_vod"), Uo = Symbol("_vsh"), Wo = Symbol(""), Bo = /(?:^|;)\s*display\s*:/;
function Ko(e, t, s) {
  const n = e.style, i = z(s);
  let r = !1;
  if (s && !i) {
    if (t)
      if (z(t))
        for (const o of t.split(";")) {
          const l = o.slice(0, o.indexOf(":")).trim();
          s[l] == null && Dt(n, l, "");
        }
      else
        for (const o in t)
          s[o] == null && Dt(n, o, "");
    for (const o in s)
      o === "display" && (r = !0), Dt(n, o, s[o]);
  } else if (i) {
    if (t !== s) {
      const o = n[Wo];
      o && (s += ";" + o), n.cssText = s, r = Bo.test(s);
    }
  } else t && e.removeAttribute("style");
  bn in e && (e[bn] = r ? n.display : "", e[Uo] && (n.display = "none"));
}
const xn = /\s*!important$/;
function Dt(e, t, s) {
  if (O(s))
    s.forEach((n) => Dt(e, t, n));
  else if (s == null && (s = ""), t.startsWith("--"))
    e.setProperty(t, s);
  else {
    const n = ko(e, t);
    xn.test(s) ? e.setProperty(
      ue(n),
      s.replace(xn, ""),
      "important"
    ) : e[n] = s;
  }
}
const vn = ["Webkit", "Moz", "ms"], as = {};
function ko(e, t) {
  const s = as[t];
  if (s)
    return s;
  let n = he(t);
  if (n !== "filter" && n in e)
    return as[t] = n;
  n = In(n);
  for (let i = 0; i < vn.length; i++) {
    const r = vn[i] + n;
    if (r in e)
      return as[t] = r;
  }
  return t;
}
const yn = "http://www.w3.org/1999/xlink";
function wn(e, t, s, n, i, r = ki(t)) {
  n && t.startsWith("xlink:") ? s == null ? e.removeAttributeNS(yn, t.slice(6, t.length)) : e.setAttributeNS(yn, t, s) : s == null || r && !Nn(s) ? e.removeAttribute(t) : e.setAttribute(
    t,
    r ? "" : tt(s) ? String(s) : s
  );
}
function Sn(e, t, s, n, i) {
  if (t === "innerHTML" || t === "textContent") {
    s != null && (e[t] = t === "innerHTML" ? Oi(s) : s);
    return;
  }
  const r = e.tagName;
  if (t === "value" && r !== "PROGRESS" && // custom elements may use _value internally
  !r.includes("-")) {
    const l = r === "OPTION" ? e.getAttribute("value") || "" : e.value, f = s == null ? (
      // #11647: value should be set as empty string for null and undefined,
      // but <input type="checkbox"> should be set as 'on'.
      e.type === "checkbox" ? "on" : ""
    ) : String(s);
    (l !== f || !("_value" in e)) && (e.value = f), s == null && e.removeAttribute(t), e._value = s;
    return;
  }
  let o = !1;
  if (s === "" || s == null) {
    const l = typeof e[t];
    l === "boolean" ? s = Nn(s) : s == null && l === "string" ? (s = "", o = !0) : l === "number" && (s = 0, o = !0);
  }
  try {
    e[t] = s;
  } catch {
  }
  o && e.removeAttribute(i || t);
}
function qo(e, t, s, n) {
  e.addEventListener(t, s, n);
}
function zo(e, t, s, n) {
  e.removeEventListener(t, s, n);
}
const Cn = Symbol("_vei");
function Go(e, t, s, n, i = null) {
  const r = e[Cn] || (e[Cn] = {}), o = r[t];
  if (n && o)
    o.value = n;
  else {
    const [l, f] = Yo(t);
    if (n) {
      const d = r[t] = Zo(
        n,
        i
      );
      qo(e, l, d, f);
    } else o && (zo(e, l, o, f), r[t] = void 0);
  }
}
const Tn = /(?:Once|Passive|Capture)$/;
function Yo(e) {
  let t;
  if (Tn.test(e)) {
    t = {};
    let n;
    for (; n = e.match(Tn); )
      e = e.slice(0, e.length - n[0].length), t[n[0].toLowerCase()] = !0;
  }
  return [e[2] === ":" ? e.slice(3) : ue(e.slice(2)), t];
}
let hs = 0;
const Jo = /* @__PURE__ */ Promise.resolve(), Xo = () => hs || (Jo.then(() => hs = 0), hs = Date.now());
function Zo(e, t) {
  const s = (n) => {
    if (!n._vts)
      n._vts = Date.now();
    else if (n._vts <= s.attached)
      return;
    Te(
      Qo(n, s.value),
      t,
      5,
      [n]
    );
  };
  return s.value = e, s.attached = Xo(), s;
}
function Qo(e, t) {
  if (O(t)) {
    const s = e.stopImmediatePropagation;
    return e.stopImmediatePropagation = () => {
      s.call(e), e._stopped = !0;
    }, t.map(
      (n) => (i) => !i._stopped && n && n(i)
    );
  } else
    return t;
}
const En = (e) => e.charCodeAt(0) === 111 && e.charCodeAt(1) === 110 && // lowercase letter
e.charCodeAt(2) > 96 && e.charCodeAt(2) < 123, el = (e, t, s, n, i, r) => {
  const o = i === "svg";
  t === "class" ? Vo(e, n, o) : t === "style" ? Ko(e, s, n) : Bt(t) ? Ts(t) || Go(e, t, s, n, r) : (t[0] === "." ? (t = t.slice(1), !0) : t[0] === "^" ? (t = t.slice(1), !1) : tl(e, t, n, o)) ? (Sn(e, t, n), !e.tagName.includes("-") && (t === "value" || t === "checked" || t === "selected") && wn(e, t, n, o, r, t !== "value")) : /* #11081 force set props for possible async custom element */ e._isVueCE && (/[A-Z]/.test(t) || !z(n)) ? Sn(e, he(t), n, r, t) : (t === "true-value" ? e._trueValue = n : t === "false-value" && (e._falseValue = n), wn(e, t, n, o));
};
function tl(e, t, s, n) {
  if (n)
    return !!(t === "innerHTML" || t === "textContent" || t in e && En(t) && R(s));
  if (t === "spellcheck" || t === "draggable" || t === "translate" || t === "autocorrect" || t === "sandbox" && e.tagName === "IFRAME" || t === "form" || t === "list" && e.tagName === "INPUT" || t === "type" && e.tagName === "TEXTAREA")
    return !1;
  if (t === "width" || t === "height") {
    const i = e.tagName;
    if (i === "IMG" || i === "VIDEO" || i === "CANVAS" || i === "SOURCE")
      return !1;
  }
  return En(t) && z(s) ? !1 : t in e;
}
const An = {};
// @__NO_SIDE_EFFECTS__
function sl(e, t, s) {
  let n = /* @__PURE__ */ ni(e, t);
  As(n) && (n = q({}, n, t));
  class i extends ks {
    constructor(o) {
      super(n, o, s);
    }
  }
  return i.def = n, i;
}
const nl = typeof HTMLElement < "u" ? HTMLElement : class {
};
class ks extends nl {
  constructor(t, s = {}, n = On) {
    super(), this._def = t, this._props = s, this._createApp = n, this._isVueCE = !0, this._instance = null, this._app = null, this._nonce = this._def.nonce, this._connected = !1, this._resolved = !1, this._patching = !1, this._dirty = !1, this._numberProps = null, this._styleChildren = /* @__PURE__ */ new WeakSet(), this._ob = null, this.shadowRoot && n !== On ? this._root = this.shadowRoot : t.shadowRoot !== !1 ? (this.attachShadow(
      q({}, t.shadowRootOptions, {
        mode: "open"
      })
    ), this._root = this.shadowRoot) : this._root = this;
  }
  connectedCallback() {
    if (!this.isConnected) return;
    !this.shadowRoot && !this._resolved && this._parseSlots(), this._connected = !0;
    let t = this;
    for (; t = t && (t.parentNode || t.host); )
      if (t instanceof ks) {
        this._parent = t;
        break;
      }
    this._instance || (this._resolved ? this._mount(this._def) : t && t._pendingResolve ? this._pendingResolve = t._pendingResolve.then(() => {
      this._pendingResolve = void 0, this._resolveDef();
    }) : this._resolveDef());
  }
  _setParent(t = this._parent) {
    t && (this._instance.parent = t._instance, this._inheritParentContext(t));
  }
  _inheritParentContext(t = this._parent) {
    t && this._app && Object.setPrototypeOf(
      this._app._context.provides,
      t._instance.provides
    );
  }
  disconnectedCallback() {
    this._connected = !1, Zn(() => {
      this._connected || (this._ob && (this._ob.disconnect(), this._ob = null), this._app && this._app.unmount(), this._instance && (this._instance.ce = void 0), this._app = this._instance = null, this._teleportTargets && (this._teleportTargets.clear(), this._teleportTargets = void 0));
    });
  }
  _processMutations(t) {
    for (const s of t)
      this._setAttr(s.attributeName);
  }
  /**
   * resolve inner component definition (handle possible async component)
   */
  _resolveDef() {
    if (this._pendingResolve)
      return;
    for (let n = 0; n < this.attributes.length; n++)
      this._setAttr(this.attributes[n].name);
    this._ob = new MutationObserver(this._processMutations.bind(this)), this._ob.observe(this, { attributes: !0 });
    const t = (n, i = !1) => {
      this._resolved = !0, this._pendingResolve = void 0;
      const { props: r, styles: o } = n;
      let l;
      if (r && !O(r))
        for (const f in r) {
          const d = r[f];
          (d === Number || d && d.type === Number) && (f in this._props && (this._props[f] = Zs(this._props[f])), (l || (l = /* @__PURE__ */ Object.create(null)))[he(f)] = !0);
        }
      this._numberProps = l, this._resolveProps(n), this.shadowRoot && this._applyStyles(o), this._mount(n);
    }, s = this._def.__asyncLoader;
    s ? this._pendingResolve = s().then((n) => {
      n.configureApp = this._def.configureApp, t(this._def = n, !0);
    }) : t(this._def);
  }
  _mount(t) {
    this._app = this._createApp(t), this._inheritParentContext(), t.configureApp && t.configureApp(this._app), this._app._ceVNode = this._createVNode(), this._app.mount(this._root);
    const s = this._instance && this._instance.exposed;
    if (s)
      for (const n in s)
        D(this, n) || Object.defineProperty(this, n, {
          // unwrap ref to be consistent with public instance behavior
          get: () => Yn(s[n])
        });
  }
  _resolveProps(t) {
    const { props: s } = t, n = O(s) ? s : Object.keys(s || {});
    for (const i of Object.keys(this))
      i[0] !== "_" && n.includes(i) && this._setProp(i, this[i]);
    for (const i of n.map(he))
      Object.defineProperty(this, i, {
        get() {
          return this._getProp(i);
        },
        set(r) {
          this._setProp(i, r, !0, !this._patching);
        }
      });
  }
  _setAttr(t) {
    if (t.startsWith("data-v-")) return;
    const s = this.hasAttribute(t);
    let n = s ? this.getAttribute(t) : An;
    const i = he(t);
    s && this._numberProps && this._numberProps[i] && (n = Zs(n)), this._setProp(i, n, !1, !0);
  }
  /**
   * @internal
   */
  _getProp(t) {
    return this._props[t];
  }
  /**
   * @internal
   */
  _setProp(t, s, n = !0, i = !1) {
    if (s !== this._props[t] && (this._dirty = !0, s === An ? delete this._props[t] : (this._props[t] = s, t === "key" && this._app && (this._app._ceVNode.key = s)), i && this._instance && this._update(), n)) {
      const r = this._ob;
      r && (this._processMutations(r.takeRecords()), r.disconnect()), s === !0 ? this.setAttribute(ue(t), "") : typeof s == "string" || typeof s == "number" ? this.setAttribute(ue(t), s + "") : s || this.removeAttribute(ue(t)), r && r.observe(this, { attributes: !0 });
    }
  }
  _update() {
    const t = this._createVNode();
    this._app && (t.appContext = this._app._context), rl(t, this._root);
  }
  _createVNode() {
    const t = {};
    this.shadowRoot || (t.onVnodeMounted = t.onVnodeUpdated = this._renderSlots.bind(this));
    const s = Le(this._def, q(t, this._props));
    return this._instance || (s.ce = (n) => {
      this._instance = n, n.ce = this, n.isCE = !0;
      const i = (r, o) => {
        this.dispatchEvent(
          new CustomEvent(
            r,
            As(o[0]) ? q({ detail: o }, o[0]) : { detail: o }
          )
        );
      };
      n.emit = (r, ...o) => {
        i(r, o), ue(r) !== r && i(ue(r), o);
      }, this._setParent();
    }), s;
  }
  _applyStyles(t, s) {
    if (!t) return;
    if (s) {
      if (s === this._def || this._styleChildren.has(s))
        return;
      this._styleChildren.add(s);
    }
    const n = this._nonce;
    for (let i = t.length - 1; i >= 0; i--) {
      const r = document.createElement("style");
      n && r.setAttribute("nonce", n), r.textContent = t[i], this.shadowRoot.prepend(r);
    }
  }
  /**
   * Only called when shadowRoot is false
   */
  _parseSlots() {
    const t = this._slots = {};
    let s;
    for (; s = this.firstChild; ) {
      const n = s.nodeType === 1 && s.getAttribute("slot") || "default";
      (t[n] || (t[n] = [])).push(s), this.removeChild(s);
    }
  }
  /**
   * Only called when shadowRoot is false
   */
  _renderSlots() {
    const t = this._getSlots(), s = this._instance.type.__scopeId;
    for (let n = 0; n < t.length; n++) {
      const i = t[n], r = i.getAttribute("name") || "default", o = this._slots[r], l = i.parentNode;
      if (o)
        for (const f of o) {
          if (s && f.nodeType === 1) {
            const d = s + "-s", a = document.createTreeWalker(f, 1);
            f.setAttribute(d, "");
            let p;
            for (; p = a.nextNode(); )
              p.setAttribute(d, "");
          }
          l.insertBefore(f, i);
        }
      else
        for (; i.firstChild; ) l.insertBefore(i.firstChild, i);
      l.removeChild(i);
    }
  }
  /**
   * @internal
   */
  _getSlots() {
    const t = [this];
    this._teleportTargets && t.push(...this._teleportTargets);
    const s = /* @__PURE__ */ new Set();
    for (const n of t) {
      const i = n.querySelectorAll("slot");
      for (let r = 0; r < i.length; r++)
        s.add(i[r]);
    }
    return Array.from(s);
  }
  /**
   * @internal
   */
  _injectChildStyle(t) {
    this._applyStyles(t.styles, t);
  }
  /**
   * @internal
   */
  _beginPatch() {
    this._patching = !0, this._dirty = !1;
  }
  /**
   * @internal
   */
  _endPatch() {
    this._patching = !1, this._dirty && this._instance && this._update();
  }
  /**
   * @internal
   */
  _removeChildStyle(t) {
  }
}
const il = /* @__PURE__ */ q({ patchProp: el }, Lo);
let Pn;
function Ri() {
  return Pn || (Pn = no(il));
}
const rl = (...e) => {
  Ri().render(...e);
}, On = (...e) => {
  const t = Ri().createApp(...e), { mount: s } = t;
  return t.mount = (n) => {
    const i = ll(n);
    if (!i) return;
    const r = t._component;
    !R(r) && !r.render && !r.template && (r.template = i.innerHTML), i.nodeType === 1 && (i.textContent = "");
    const o = s(i, !1, ol(i));
    return i instanceof Element && (i.removeAttribute("v-cloak"), i.setAttribute("data-v-app", "")), o;
  }, t;
};
function ol(e) {
  if (e instanceof SVGElement)
    return "svg";
  if (typeof MathMLElement == "function" && e instanceof MathMLElement)
    return "mathml";
}
function ll(e) {
  return z(e) ? document.querySelector(e) : e;
}
const cl = { class: "header-content" }, fl = { class: "branding" }, ul = { class: "candles" }, al = /* @__PURE__ */ ni({
  __name: "Header.ce",
  props: {
    theme: { default: "spooky", type: String }
  },
  setup(e) {
    const t = pr([
      { id: 1, flickering: !1 },
      { id: 2, flickering: !1 },
      { id: 3, flickering: !1 }
    ]);
    let s;
    const n = () => {
      s = window.setInterval(() => {
        const r = Math.floor(Math.random() * t.value.length);
        t.value[r].flickering = !0, setTimeout(() => {
          t.value[r].flickering = !1;
        }, 200);
      }, 2e3);
    };
    li(() => {
      n();
    }), Vs(() => {
      s && clearInterval(s);
    });
    const i = (r) => {
      r.preventDefault();
      const o = new CustomEvent("open-history", {
        bubbles: !0,
        composed: !0
      });
      window.dispatchEvent(o);
    };
    return (r, o) => (fs(), us("header", {
      class: mt(["vue-header", e.theme])
    }, [
      re("div", cl, [
        re("div", fl, [
          re("div", ul, [
            (fs(!0), us(ye, null, Ur(t.value, (l) => (fs(), us("div", {
              key: l.id,
              class: mt(["candle", { flickering: l.flickering }])
            }, [...o[0] || (o[0] = [
              re("div", { class: "flame" }, "🕯️", -1)
            ])], 2))), 128))
          ]),
          o[1] || (o[1] = re("div", { class: "title-section" }, [
            re("h1", { class: "title" }, "Frankenstein's Séance"),
            re("p", { class: "subtitle" }, "Where Legendary Programmers Review Your Code")
          ], -1))
        ]),
        re("nav", { class: "navigation" }, [
          re("a", {
            href: "#history",
            class: "nav-link",
            onClick: i
          }, "📜 History")
        ])
      ]),
      o[2] || (o[2] = re("div", {
        class: "microfrontend-badge vue",
        title: "This header is built with Vue.js 3 and compiled to a Web Component"
      }, [
        re("span", { class: "framework-icon" }, "V"),
        re("span", { class: "framework-name" }, "Vue.js")
      ], -1))
    ], 2));
  }
}), hl = ".vue-header{position:relative;background:linear-gradient(135deg,#1a1a2e,#16213e);border-bottom:2px solid #42b883;padding:1.5rem 2rem;box-shadow:0 4px 20px #00000080}.vue-header.spooky{background:linear-gradient(135deg,#0f0f1e,#1a1a2e);border-bottom:2px solid #42b883}.header-content{max-width:1200px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem}.branding{display:flex;align-items:center;gap:1rem;flex:1}.title-section{display:flex;flex-direction:column;gap:.25rem}.candles{display:flex;gap:.5rem}.candle{font-size:1.5rem;transition:all .2s ease}.candle .flame{animation:gentle-flicker 3s ease-in-out infinite}.candle.flickering .flame{animation:intense-flicker .2s ease-in-out;opacity:.5}@keyframes gentle-flicker{0%,to{transform:scale(1) translateY(0);opacity:1}50%{transform:scale(.95) translateY(-2px);opacity:.9}}@keyframes intense-flicker{0%,to{transform:scale(1);opacity:1}50%{transform:scale(.7);opacity:.3}}.title{font-size:1.8rem;font-weight:700;color:#42b883;margin:0;text-shadow:0 0 10px rgba(66,184,131,.5);font-family:Georgia,serif;letter-spacing:1px}.subtitle{font-size:.9rem;color:#a0a0a0;margin:0;font-style:italic}.navigation{display:flex;gap:1.5rem;align-items:center}.nav-link{color:#42b883;text-decoration:none;font-size:1rem;font-weight:500;padding:.5rem 1rem;border-radius:4px;transition:all .3s ease;border:1px solid transparent}.nav-link:hover{background:#42b8831a;border-color:#42b883;box-shadow:0 0 10px #42b8834d}.microfrontend-badge{position:absolute;top:12px;right:12px;background:#42b88326;border:1px solid rgba(66,184,131,.4);color:#42b883;padding:6px 12px;border-radius:6px;font-size:11px;font-weight:600;display:flex;align-items:center;gap:6px;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);cursor:help;transition:all .3s ease;z-index:100}.microfrontend-badge:hover{transform:scale(1.1);box-shadow:0 4px 12px #42b88366}.framework-icon{font-size:16px;font-weight:900;font-family:Arial Black,sans-serif;color:#42b883;text-shadow:0 0 8px rgba(66,184,131,.6);letter-spacing:-1px}.framework-name{font-weight:600}@media (max-width: 768px){.vue-header{padding:1rem}.header-content{flex-direction:column;align-items:flex-start}.branding{flex-direction:column;align-items:flex-start;gap:.5rem}.title{font-size:1.5rem}.navigation{width:100%;justify-content:space-around}.microfrontend-badge{top:8px;right:8px;font-size:10px;padding:4px 8px}}", dl = (e, t) => {
  const s = e.__vccOpts || e;
  for (const [n, i] of t)
    s[n] = i;
  return s;
}, pl = /* @__PURE__ */ dl(al, [["styles", [hl]]]), gl = /* @__PURE__ */ sl(pl);
customElements.get("vue-header") || (customElements.define("vue-header", gl), console.log("vue-header custom element registered"));
export {
  gl as VueHeader
};
