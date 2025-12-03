const ye = (e, t) => e === t, we = Symbol("solid-track"), B = {
  equals: ye
};
let ce = he;
const j = 1, M = 2, ue = {
  owned: null,
  cleanups: null,
  context: null,
  owner: null
};
var m = null;
let X = null, xe = null, g = null, _ = null, k = null, W = 0;
function F(e, t) {
  const n = g, r = m, s = e.length === 0, i = t === void 0 ? r : t, o = s ? ue : {
    owned: null,
    cleanups: null,
    context: i ? i.context : null,
    owner: i
  }, l = s ? e : () => e(() => z(() => L(o)));
  m = o, g = null;
  try {
    return V(l, !0);
  } finally {
    g = n, m = r;
  }
}
function I(e, t) {
  t = t ? Object.assign({}, B, t) : B;
  const n = {
    value: e,
    observers: null,
    observerSlots: null,
    comparator: t.equals || void 0
  }, r = (s) => (typeof s == "function" && (s = s(n.value)), de(n, s));
  return [fe.bind(n), r];
}
function q(e, t, n) {
  const r = ee(e, t, !1, j);
  R(r);
}
function Y(e, t, n) {
  ce = Se;
  const r = ee(e, t, !1, j);
  r.user = !0, k ? k.push(r) : R(r);
}
function N(e, t, n) {
  n = n ? Object.assign({}, B, n) : B;
  const r = ee(e, t, !0, 0);
  return r.observers = null, r.observerSlots = null, r.comparator = n.equals || void 0, R(r), fe.bind(r);
}
function z(e) {
  if (g === null) return e();
  const t = g;
  g = null;
  try {
    return e();
  } finally {
    g = t;
  }
}
function ve(e) {
  return m === null || (m.cleanups === null ? m.cleanups = [e] : m.cleanups.push(e)), e;
}
function fe() {
  if (this.sources && this.state)
    if (this.state === j) R(this);
    else {
      const e = _;
      _ = null, V(() => J(this), !1), _ = e;
    }
  if (g) {
    const e = this.observers ? this.observers.length : 0;
    g.sources ? (g.sources.push(this), g.sourceSlots.push(e)) : (g.sources = [this], g.sourceSlots = [e]), this.observers ? (this.observers.push(g), this.observerSlots.push(g.sources.length - 1)) : (this.observers = [g], this.observerSlots = [g.sources.length - 1]);
  }
  return this.value;
}
function de(e, t, n) {
  let r = e.value;
  return (!e.comparator || !e.comparator(r, t)) && (e.value = t, e.observers && e.observers.length && V(() => {
    for (let s = 0; s < e.observers.length; s += 1) {
      const i = e.observers[s], o = X && X.running;
      o && X.disposed.has(i), (o ? !i.tState : !i.state) && (i.pure ? _.push(i) : k.push(i), i.observers && pe(i)), o || (i.state = j);
    }
    if (_.length > 1e6)
      throw _ = [], new Error();
  }, !1)), t;
}
function R(e) {
  if (!e.fn) return;
  L(e);
  const t = W;
  _e(e, e.value, t);
}
function _e(e, t, n) {
  let r;
  const s = m, i = g;
  g = m = e;
  try {
    r = e.fn(t);
  } catch (o) {
    return e.pure && (e.state = j, e.owned && e.owned.forEach(L), e.owned = null), e.updatedAt = n + 1, ge(o);
  } finally {
    g = i, m = s;
  }
  (!e.updatedAt || e.updatedAt <= n) && (e.updatedAt != null && "observers" in e ? de(e, r) : e.value = r, e.updatedAt = n);
}
function ee(e, t, n, r = j, s) {
  const i = {
    fn: e,
    state: r,
    updatedAt: null,
    owned: null,
    sources: null,
    sourceSlots: null,
    cleanups: null,
    value: t,
    owner: m,
    context: m ? m.context : null,
    pure: n
  };
  return m === null || m !== ue && (m.owned ? m.owned.push(i) : m.owned = [i]), i;
}
function G(e) {
  if (e.state === 0) return;
  if (e.state === M) return J(e);
  if (e.suspense && z(e.suspense.inFallback)) return e.suspense.effects.push(e);
  const t = [e];
  for (; (e = e.owner) && (!e.updatedAt || e.updatedAt < W); )
    e.state && t.push(e);
  for (let n = t.length - 1; n >= 0; n--)
    if (e = t[n], e.state === j)
      R(e);
    else if (e.state === M) {
      const r = _;
      _ = null, V(() => J(e, t[0]), !1), _ = r;
    }
}
function V(e, t) {
  if (_) return e();
  let n = !1;
  t || (_ = []), k ? n = !0 : k = [], W++;
  try {
    const r = e();
    return Ce(n), r;
  } catch (r) {
    n || (k = null), _ = null, ge(r);
  }
}
function Ce(e) {
  if (_ && (he(_), _ = null), e) return;
  const t = k;
  k = null, t.length && V(() => ce(t), !1);
}
function he(e) {
  for (let t = 0; t < e.length; t++) G(e[t]);
}
function Se(e) {
  let t, n = 0;
  for (t = 0; t < e.length; t++) {
    const r = e[t];
    r.user ? e[n++] = r : G(r);
  }
  for (t = 0; t < n; t++) G(e[t]);
}
function J(e, t) {
  e.state = 0;
  for (let n = 0; n < e.sources.length; n += 1) {
    const r = e.sources[n];
    if (r.sources) {
      const s = r.state;
      s === j ? r !== t && (!r.updatedAt || r.updatedAt < W) && G(r) : s === M && J(r, t);
    }
  }
}
function pe(e) {
  for (let t = 0; t < e.observers.length; t += 1) {
    const n = e.observers[t];
    n.state || (n.state = M, n.pure ? _.push(n) : k.push(n), n.observers && pe(n));
  }
}
function L(e) {
  let t;
  if (e.sources)
    for (; e.sources.length; ) {
      const n = e.sources.pop(), r = e.sourceSlots.pop(), s = n.observers;
      if (s && s.length) {
        const i = s.pop(), o = n.observerSlots.pop();
        r < s.length && (i.sourceSlots[o] = r, s[r] = i, n.observerSlots[r] = o);
      }
    }
  if (e.tOwned) {
    for (t = e.tOwned.length - 1; t >= 0; t--) L(e.tOwned[t]);
    delete e.tOwned;
  }
  if (e.owned) {
    for (t = e.owned.length - 1; t >= 0; t--) L(e.owned[t]);
    e.owned = null;
  }
  if (e.cleanups) {
    for (t = e.cleanups.length - 1; t >= 0; t--) e.cleanups[t]();
    e.cleanups = null;
  }
  e.state = 0;
}
function Ae(e) {
  return e instanceof Error ? e : new Error(typeof e == "string" ? e : "Unknown error", {
    cause: e
  });
}
function ge(e, t = m) {
  throw Ae(e);
}
const $e = Symbol("fallback");
function ie(e) {
  for (let t = 0; t < e.length; t++) e[t]();
}
function Ee(e, t, n = {}) {
  let r = [], s = [], i = [], o = 0, l = t.length > 1 ? [] : null;
  return ve(() => ie(i)), () => {
    let f = e() || [], c = f.length, u, a;
    return f[we], z(() => {
      let w, b, d, x, y, v, A, C, O;
      if (c === 0)
        o !== 0 && (ie(i), i = [], r = [], s = [], o = 0, l && (l = [])), n.fallback && (r = [$e], s[0] = F(($) => (i[0] = $, n.fallback())), o = 1);
      else if (o === 0) {
        for (s = new Array(c), a = 0; a < c; a++)
          r[a] = f[a], s[a] = F(h);
        o = c;
      } else {
        for (d = new Array(c), x = new Array(c), l && (y = new Array(c)), v = 0, A = Math.min(o, c); v < A && r[v] === f[v]; v++) ;
        for (A = o - 1, C = c - 1; A >= v && C >= v && r[A] === f[C]; A--, C--)
          d[C] = s[A], x[C] = i[A], l && (y[C] = l[A]);
        for (w = /* @__PURE__ */ new Map(), b = new Array(C + 1), a = C; a >= v; a--)
          O = f[a], u = w.get(O), b[a] = u === void 0 ? -1 : u, w.set(O, a);
        for (u = v; u <= A; u++)
          O = r[u], a = w.get(O), a !== void 0 && a !== -1 ? (d[a] = s[u], x[a] = i[u], l && (y[a] = l[u]), a = b[a], w.set(O, a)) : i[u]();
        for (a = v; a < c; a++)
          a in d ? (s[a] = d[a], i[a] = x[a], l && (l[a] = y[a], l[a](a))) : s[a] = F(h);
        s = s.slice(0, o = c), r = f.slice(0);
      }
      return s;
    });
    function h(w) {
      if (i[a] = w, l) {
        const [b, d] = I(a);
        return l[a] = d, t(f[a], b);
      }
      return t(f[a]);
    }
  };
}
function E(e, t) {
  return z(() => e(t || {}));
}
const ke = (e) => `Stale read from <${e}>.`;
function Q(e) {
  const t = "fallback" in e && {
    fallback: () => e.fallback
  };
  return N(Ee(() => e.each, e.children, t || void 0));
}
function T(e) {
  const t = e.keyed, n = N(() => e.when, void 0, void 0), r = t ? n : N(n, void 0, {
    equals: (s, i) => !s == !i
  });
  return N(() => {
    const s = r();
    if (s) {
      const i = e.children;
      return typeof i == "function" && i.length > 0 ? z(() => i(t ? s : () => {
        if (!z(r)) throw ke("Show");
        return n();
      })) : i;
    }
    return e.fallback;
  }, void 0, void 0);
}
const K = (e) => N(() => e());
function Oe(e, t, n) {
  let r = n.length, s = t.length, i = r, o = 0, l = 0, f = t[s - 1].nextSibling, c = null;
  for (; o < s || l < i; ) {
    if (t[o] === n[l]) {
      o++, l++;
      continue;
    }
    for (; t[s - 1] === n[i - 1]; )
      s--, i--;
    if (s === o) {
      const u = i < r ? l ? n[l - 1].nextSibling : n[i - l] : f;
      for (; l < i; ) e.insertBefore(n[l++], u);
    } else if (i === l)
      for (; o < s; )
        (!c || !c.has(t[o])) && t[o].remove(), o++;
    else if (t[o] === n[i - 1] && n[l] === t[s - 1]) {
      const u = t[--s].nextSibling;
      e.insertBefore(n[l++], t[o++].nextSibling), e.insertBefore(n[--i], u), t[s] = n[i];
    } else {
      if (!c) {
        c = /* @__PURE__ */ new Map();
        let a = l;
        for (; a < i; ) c.set(n[a], a++);
      }
      const u = c.get(t[o]);
      if (u != null)
        if (l < u && u < i) {
          let a = o, h = 1, w;
          for (; ++a < s && a < i && !((w = c.get(t[a])) == null || w !== u + h); )
            h++;
          if (h > u - l) {
            const b = t[o];
            for (; l < u; ) e.insertBefore(n[l++], b);
          } else e.replaceChild(n[l++], t[o++]);
        } else o++;
      else t[o++].remove();
    }
  }
}
function S(e, t, n, r) {
  let s;
  const i = () => {
    const l = document.createElement("template");
    return l.innerHTML = e, l.content.firstChild;
  }, o = () => (s || (s = i())).cloneNode(!0);
  return o.cloneNode = o, o;
}
function U(e, t, n) {
  n != null ? e.style.setProperty(t, n) : e.style.removeProperty(t);
}
function p(e, t, n, r) {
  if (n !== void 0 && !r && (r = []), typeof t != "function") return H(e, t, r, n);
  q((s) => H(e, t(), s, n), r);
}
function H(e, t, n, r, s) {
  for (; typeof n == "function"; ) n = n();
  if (t === n) return n;
  const i = typeof t, o = r !== void 0;
  if (e = o && n[0] && n[0].parentNode || e, i === "string" || i === "number") {
    if (i === "number" && (t = t.toString(), t === n))
      return n;
    if (o) {
      let l = n[0];
      l && l.nodeType === 3 ? l.data !== t && (l.data = t) : l = document.createTextNode(t), n = P(e, n, r, l);
    } else
      n !== "" && typeof n == "string" ? n = e.firstChild.data = t : n = e.textContent = t;
  } else if (t == null || i === "boolean")
    n = P(e, n, r);
  else {
    if (i === "function")
      return q(() => {
        let l = t();
        for (; typeof l == "function"; ) l = l();
        n = H(e, l, n, r);
      }), () => n;
    if (Array.isArray(t)) {
      const l = [], f = n && Array.isArray(n);
      if (D(l, t, n, s))
        return q(() => n = H(e, l, n, r, !0)), () => n;
      if (l.length === 0) {
        if (n = P(e, n, r), o) return n;
      } else f ? n.length === 0 ? le(e, l, r) : Oe(e, n, l) : (n && P(e), le(e, l));
      n = l;
    } else if (t.nodeType) {
      if (Array.isArray(n)) {
        if (o) return n = P(e, n, r, t);
        P(e, n, null, t);
      } else n == null || n === "" || !e.firstChild ? e.appendChild(t) : e.replaceChild(t, e.firstChild);
      n = t;
    }
  }
  return n;
}
function D(e, t, n, r) {
  let s = !1;
  for (let i = 0, o = t.length; i < o; i++) {
    let l = t[i], f = n && n[e.length], c;
    if (!(l == null || l === !0 || l === !1)) if ((c = typeof l) == "object" && l.nodeType)
      e.push(l);
    else if (Array.isArray(l))
      s = D(e, l, f) || s;
    else if (c === "function")
      if (r) {
        for (; typeof l == "function"; ) l = l();
        s = D(e, Array.isArray(l) ? l : [l], Array.isArray(f) ? f : [f]) || s;
      } else
        e.push(l), s = !0;
    else {
      const u = String(l);
      f && f.nodeType === 3 && f.data === u ? e.push(f) : e.push(document.createTextNode(u));
    }
  }
  return s;
}
function le(e, t, n = null) {
  for (let r = 0, s = t.length; r < s; r++) e.insertBefore(t[r], n);
}
function P(e, t, n, r) {
  if (n === void 0) return e.textContent = "";
  const s = r || document.createTextNode("");
  if (t.length) {
    let i = !1;
    for (let o = t.length - 1; o >= 0; o--) {
      const l = t[o];
      if (s !== l) {
        const f = l.parentNode === e;
        !i && !o ? f ? e.replaceChild(s, l) : e.insertBefore(s, n) : f && l.remove();
      } else i = !0;
    }
  } else e.insertBefore(s, n);
  return [s];
}
function Te(e) {
  return Object.keys(e).reduce((n, r) => {
    const s = e[r];
    return n[r] = Object.assign({}, s), be(s.value) && !Ne(s.value) && !Array.isArray(s.value) && (n[r].value = Object.assign({}, s.value)), Array.isArray(s.value) && (n[r].value = s.value.slice(0)), n;
  }, {});
}
function je(e) {
  return e ? Object.keys(e).reduce((n, r) => {
    const s = e[r];
    return n[r] = be(s) && "value" in s ? s : {
      value: s
    }, n[r].attribute || (n[r].attribute = Ie(r)), n[r].parse = "parse" in n[r] ? n[r].parse : typeof n[r].value != "string", n;
  }, {}) : {};
}
function Pe(e) {
  return Object.keys(e).reduce((n, r) => (n[r] = e[r].value, n), {});
}
function ze(e, t) {
  const n = Te(t);
  return Object.keys(t).forEach((s) => {
    const i = n[s], o = e.getAttribute(i.attribute), l = e[s];
    o != null && (i.value = i.parse ? me(o) : o), l != null && (i.value = Array.isArray(l) ? l.slice(0) : l), i.reflect && oe(e, i.attribute, i.value, !!i.parse), Object.defineProperty(e, s, {
      get() {
        return i.value;
      },
      set(f) {
        const c = i.value;
        i.value = f, i.reflect && oe(this, i.attribute, i.value, !!i.parse);
        for (let u = 0, a = this.__propertyChangedCallbacks.length; u < a; u++)
          this.__propertyChangedCallbacks[u](s, f, c);
      },
      enumerable: !0,
      configurable: !0
    });
  }), n;
}
function me(e) {
  if (e)
    try {
      return JSON.parse(e);
    } catch {
      return e;
    }
}
function oe(e, t, n, r) {
  if (n == null || n === !1) return e.removeAttribute(t);
  let s = r ? JSON.stringify(n) : n;
  e.__updating[t] = !0, s === "true" && (s = ""), e.setAttribute(t, s), Promise.resolve().then(() => delete e.__updating[t]);
}
function Ie(e) {
  return e.replace(/\.?([A-Z]+)/g, (t, n) => "-" + n.toLowerCase()).replace("_", "-").replace(/^-/, "");
}
function be(e) {
  return e != null && (typeof e == "object" || typeof e == "function");
}
function Ne(e) {
  return Object.prototype.toString.call(e) === "[object Function]";
}
function Le(e) {
  return typeof e == "function" && e.toString().indexOf("class") === 0;
}
let Z;
function Re(e, t) {
  const n = Object.keys(t);
  return class extends e {
    static get observedAttributes() {
      return n.map((s) => t[s].attribute);
    }
    constructor() {
      super(), this.__initialized = !1, this.__released = !1, this.__releaseCallbacks = [], this.__propertyChangedCallbacks = [], this.__updating = {}, this.props = {};
      for (let s of n)
        this[s] = void 0;
    }
    connectedCallback() {
      if (this.__initialized) return;
      this.__releaseCallbacks = [], this.__propertyChangedCallbacks = [], this.__updating = {}, this.props = ze(this, t);
      const s = Pe(this.props), i = this.Component, o = Z;
      try {
        Z = this, this.__initialized = !0, Le(i) ? new i(s, {
          element: this
        }) : i(s, {
          element: this
        });
      } finally {
        Z = o;
      }
    }
    async disconnectedCallback() {
      if (await Promise.resolve(), this.isConnected) return;
      this.__propertyChangedCallbacks.length = 0;
      let s = null;
      for (; s = this.__releaseCallbacks.pop(); ) s(this);
      delete this.__initialized, this.__released = !0;
    }
    attributeChangedCallback(s, i, o) {
      if (this.__initialized && !this.__updating[s] && (s = this.lookupProp(s), s in t)) {
        if (o == null && !this[s]) return;
        this[s] = t[s].parse ? me(o) : o;
      }
    }
    lookupProp(s) {
      if (t)
        return n.find((i) => s === i || s === t[i].attribute);
    }
    get renderRoot() {
      return this.shadowRoot || this.attachShadow({
        mode: "open"
      });
    }
    addReleaseCallback(s) {
      this.__releaseCallbacks.push(s);
    }
    addPropertyChangedCallback(s) {
      this.__propertyChangedCallbacks.push(s);
    }
  };
}
function Ve(e, t = {}, n = {}) {
  const {
    BaseElement: r = HTMLElement,
    extension: s,
    customElements: i = window.customElements
  } = n;
  return (o) => {
    let l = i.get(e);
    return l ? (l.prototype.Component = o, l) : (l = Re(r, je(t)), l.prototype.Component = o, l.prototype.registeredTag = e, i.define(e, l, s), l);
  };
}
function Ke(e) {
  const t = Object.keys(e), n = {};
  for (let r = 0; r < t.length; r++) {
    const [s, i] = I(e[t[r]]);
    Object.defineProperty(n, t[r], {
      get: s,
      set(o) {
        i(() => o);
      }
    });
  }
  return n;
}
function Ue(e) {
  if (e.assignedSlot && e.assignedSlot._$owner) return e.assignedSlot._$owner;
  let t = e.parentNode;
  for (; t && !t._$owner && !(t.assignedSlot && t.assignedSlot._$owner); )
    t = t.parentNode;
  return t && t.assignedSlot ? t.assignedSlot._$owner : e._$owner;
}
function Fe(e) {
  return (t, n) => {
    const { element: r } = n;
    return F((s) => {
      const i = Ke(t);
      r.addPropertyChangedCallback((l, f) => i[l] = f), r.addReleaseCallback(() => {
        r.renderRoot.textContent = "", s();
      });
      const o = e(i, n);
      return p(r.renderRoot, o);
    }, Ue(r));
  };
}
function Be(e, t, n) {
  return arguments.length === 2 && (n = t, t = {}), Ve(e, t)(Fe(n));
}
var Me = /* @__PURE__ */ S("<div class=loading-state><div class=loading-spinner></div><p class=loading-text>Synthesizing insights from the spirits..."), qe = /* @__PURE__ */ S("<div class=empty-state><div class=empty-state-icon>🔮</div><p>Awaiting the wisdom of the legendary programmers..."), Ge = /* @__PURE__ */ S("<h3 class=section-title><span class=section-icon>🎯</span>Common Themes"), Je = /* @__PURE__ */ S("<ul class=themes-list>"), He = /* @__PURE__ */ S("<h3 class=section-title><span class=section-icon>💡</span>Unique Insights"), We = /* @__PURE__ */ S("<ul class=insights-list>"), Xe = /* @__PURE__ */ S("<div class=code-example><div class=code-header>💻 Recommended Code Example</div><div class=code-content><pre>"), Ye = /* @__PURE__ */ S("<div class=final-verdict><h3 class=section-title><span class=section-icon>⚖️</span>Final Verdict</h3><p class=final-verdict-text>"), Qe = /* @__PURE__ */ S("<div class=synthesis-section><h3 class=section-title><span class=section-icon>📝</span>Summary</h3><div class=summary-text>"), Ze = /* @__PURE__ */ S("<div class=recommendations-section><h3 class=section-title><span class=section-icon>🎯</span>Prioritized Recommendations</h3><ul class=recommendations-list>"), De = /* @__PURE__ */ S(`<div class=results-container><style>
        .results-container {
          position: relative;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          border: 2px solid rgba(118, 169, 250, 0.3);
          border-radius: 12px;
          padding: 2rem;
          color: #e0e0e0;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
          min-height: 300px;
        }

        .microfrontend-badge {
          position: absolute;
          top: 12px;
          right: 12px;
          background: rgba(118, 169, 250, 0.15);
          border: 1px solid rgba(118, 169, 250, 0.4);
          color: #76a9fa;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 6px;
          z-index: 100;
          backdrop-filter: blur(10px);
          cursor: help;
          transition: all 0.3s ease;
        }

        .microfrontend-badge:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 12px rgba(118, 169, 250, 0.3);
        }

        .framework-icon {
          font-size: 14px;
        }

        .framework-name {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }

        .results-header {
          margin-bottom: 2rem;
        }

        .results-title {
          font-size: 2rem;
          font-weight: 700;
          color: #76a9fa;
          margin: 0 0 1rem 0;
          text-shadow: 0 0 20px rgba(118, 169, 250, 0.5);
        }

        .loading-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 200px;
          gap: 1rem;
        }

        .loading-spinner {
          width: 50px;
          height: 50px;
          border: 4px solid rgba(118, 169, 250, 0.2);
          border-top-color: #76a9fa;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .loading-text {
          color: #76a9fa;
          font-size: 1.1rem;
        }

        .empty-state {
          text-align: center;
          padding: 3rem 1rem;
          color: #9ca3af;
        }

        .empty-state-icon {
          font-size: 3rem;
          margin-bottom: 1rem;
          opacity: 0.5;
        }

        .synthesis-section {
          margin-bottom: 2rem;
          animation: fadeInGlow 0.6s ease-in;
        }

        @keyframes fadeInGlow {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .section-title {
          font-size: 1.5rem;
          font-weight: 600;
          color: #76a9fa;
          margin: 0 0 1rem 0;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .section-icon {
          font-size: 1.3rem;
        }

        .summary-text {
          font-size: 1.1rem;
          line-height: 1.8;
          color: #d1d5db;
          margin-bottom: 1.5rem;
          padding: 1rem;
          background: rgba(0, 0, 0, 0.2);
          border-left: 4px solid #76a9fa;
          border-radius: 4px;
        }

        .themes-list, .insights-list {
          list-style: none;
          padding: 0;
          margin: 1rem 0;
        }

        .themes-list li, .insights-list li {
          padding: 0.75rem 1rem;
          margin-bottom: 0.5rem;
          background: rgba(118, 169, 250, 0.1);
          border-left: 3px solid #76a9fa;
          border-radius: 4px;
          transition: all 0.3s ease;
        }

        .themes-list li:hover, .insights-list li:hover {
          background: rgba(118, 169, 250, 0.2);
          transform: translateX(5px);
        }

        .code-example {
          margin: 1.5rem 0;
          background: #0d1117;
          border: 1px solid rgba(118, 169, 250, 0.3);
          border-radius: 8px;
          overflow: hidden;
        }

        .code-header {
          background: rgba(118, 169, 250, 0.1);
          padding: 0.75rem 1rem;
          font-size: 0.9rem;
          color: #76a9fa;
          font-weight: 600;
          border-bottom: 1px solid rgba(118, 169, 250, 0.3);
        }

        .code-content {
          padding: 1rem;
          overflow-x: auto;
        }

        .code-content pre {
          margin: 0;
          font-family: 'Courier New', Courier, monospace;
          font-size: 0.9rem;
          line-height: 1.6;
          color: #e0e0e0;
        }

        .final-verdict {
          padding: 1.5rem;
          background: linear-gradient(135deg, rgba(118, 169, 250, 0.1) 0%, rgba(118, 169, 250, 0.05) 100%);
          border: 2px solid rgba(118, 169, 250, 0.3);
          border-radius: 8px;
          margin-top: 2rem;
        }

        .final-verdict-text {
          font-size: 1.05rem;
          line-height: 1.8;
          color: #d1d5db;
        }

        .recommendations-section {
          margin-top: 2rem;
          animation: fadeInGlow 0.8s ease-in;
        }

        .recommendations-list {
          list-style: none;
          padding: 0;
          margin: 1rem 0;
        }

        .recommendation-item {
          padding: 1.25rem;
          margin-bottom: 1rem;
          background: rgba(0, 0, 0, 0.3);
          border-left: 4px solid;
          border-radius: 8px;
          transition: all 0.3s ease;
        }

        .recommendation-item:hover {
          transform: translateX(5px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }

        .recommendation-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.75rem;
        }

        .recommendation-title {
          font-size: 1.1rem;
          font-weight: 600;
          color: #e0e0e0;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .priority-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          background: rgba(118, 169, 250, 0.2);
          border: 1px solid #76a9fa;
          border-radius: 50%;
          font-size: 0.85rem;
          font-weight: 700;
          color: #76a9fa;
        }

        .impact-badge {
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.85rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .recommendation-description {
          color: #d1d5db;
          line-height: 1.6;
        }
      </style><div class="microfrontend-badge solid"title="This component is built with Solid.js"><span class=framework-icon>💠</span><span class=framework-name>Solid.js</span></div><div class=results-header><h2 class=results-title>⚡ The Final Verdict`), ae = /* @__PURE__ */ S("<li>"), et = /* @__PURE__ */ S("<li class=recommendation-item><div class=recommendation-header><div class=recommendation-title><span class=priority-badge></span></div><span class=impact-badge></span></div><p class=recommendation-description>");
Be("solid-results", {
  synthesis: void 0,
  recommendations: void 0,
  loading: !1
}, (e) => {
  const [t, n] = I(null), [r, s] = I([]), [i, o] = I(!1);
  Y(() => {
    if (console.log("Props changed:", {
      synthesis: e.synthesis,
      recommendations: e.recommendations,
      loading: e.loading
    }), e.synthesis)
      try {
        const c = typeof e.synthesis == "string" ? JSON.parse(e.synthesis) : e.synthesis;
        console.log("Parsed synthesis:", c), n(c);
      } catch (c) {
        console.error("Failed to parse synthesis:", c), n(null);
      }
    else
      n(null);
  }), Y(() => {
    const c = e.recommendations, u = t()?.recommendations;
    let a = c || u;
    if (a)
      try {
        const h = typeof a == "string" ? JSON.parse(a) : a;
        if (console.log("Parsed recommendations:", h), Array.isArray(h)) {
          const w = h.map((b, d) => typeof b == "object" && b.title ? b : {
            priority: d + 1,
            title: `Recommendation ${d + 1}`,
            description: typeof b == "string" ? b : JSON.stringify(b),
            impact: "medium"
          });
          s(w);
        } else
          s([]);
      } catch (h) {
        console.error("Failed to parse recommendations:", h), s([]);
      }
    else
      s([]);
  }), Y(() => {
    const c = e.loading, u = c === "true" || c === !0;
    console.log("Loading state:", u), o(u);
  });
  const l = (c) => {
    switch (c) {
      case "critical":
        return "#dc2626";
      case "high":
        return "#ea580c";
      case "medium":
        return "#d97706";
      case "low":
        return "#65a30d";
      default:
        return "#6b7280";
    }
  }, f = (c) => c ? c.charAt(0).toUpperCase() + c.slice(1) : "Unknown";
  return (() => {
    var c = De(), u = c.firstChild, a = u.nextSibling;
    return a.nextSibling, p(c, E(T, {
      get when() {
        return i();
      },
      get children() {
        return Me();
      }
    }), null), p(c, E(T, {
      get when() {
        return K(() => !i())() && !t();
      },
      get children() {
        return qe();
      }
    }), null), p(c, E(T, {
      get when() {
        return K(() => !i())() && t();
      },
      get children() {
        return [(() => {
          var h = Qe(), w = h.firstChild, b = w.nextSibling;
          return p(b, () => t()?.summary), p(h, E(T, {
            get when() {
              return K(() => !!t()?.commonThemes)() && t().commonThemes.length > 0;
            },
            get children() {
              return [Ge(), (() => {
                var d = Je();
                return p(d, E(Q, {
                  get each() {
                    return t()?.commonThemes;
                  },
                  children: (x) => (() => {
                    var y = ae();
                    return p(y, x), y;
                  })()
                })), d;
              })()];
            }
          }), null), p(h, E(T, {
            get when() {
              return K(() => !!t()?.uniqueInsights)() && t().uniqueInsights.length > 0;
            },
            get children() {
              return [He(), (() => {
                var d = We();
                return p(d, E(Q, {
                  get each() {
                    return t()?.uniqueInsights;
                  },
                  children: (x) => (() => {
                    var y = ae();
                    return p(y, x), y;
                  })()
                })), d;
              })()];
            }
          }), null), p(h, E(T, {
            get when() {
              return t()?.codeExample;
            },
            get children() {
              var d = Xe(), x = d.firstChild, y = x.nextSibling, v = y.firstChild;
              return p(v, () => t()?.codeExample), d;
            }
          }), null), p(h, E(T, {
            get when() {
              return t()?.finalVerdict;
            },
            get children() {
              var d = Ye(), x = d.firstChild, y = x.nextSibling;
              return p(y, () => t()?.finalVerdict), d;
            }
          }), null), h;
        })(), E(T, {
          get when() {
            return r().length > 0;
          },
          get children() {
            var h = Ze(), w = h.firstChild, b = w.nextSibling;
            return p(b, E(Q, {
              get each() {
                return r();
              },
              children: (d) => (() => {
                var x = et(), y = x.firstChild, v = y.firstChild, A = v.firstChild, C = v.nextSibling, O = y.nextSibling;
                return p(A, () => d.priority), p(v, () => d.title, null), p(C, () => f(d.impact)), p(O, () => d.description), q(($) => {
                  var te = l(d.impact), ne = l(d.impact) + "20", se = l(d.impact), re = `1px solid ${l(d.impact)}`;
                  return te !== $.e && U(x, "border-left-color", $.e = te), ne !== $.t && U(C, "background-color", $.t = ne), se !== $.a && U(C, "color", $.a = se), re !== $.o && U(C, "border", $.o = re), $;
                }, {
                  e: void 0,
                  t: void 0,
                  a: void 0,
                  o: void 0
                }), x;
              })()
            })), h;
          }
        })];
      }
    }), null), c;
  })();
});
console.log("Solid.js Results Panel Web Component loaded");
