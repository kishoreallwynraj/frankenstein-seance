var he = Object.defineProperty;
var me = (t, e, s) => e in t ? he(t, e, { enumerable: !0, configurable: !0, writable: !0, value: s }) : t[e] = s;
var C = (t, e, s) => me(t, typeof e != "symbol" ? e + "" : e, s);
function P() {
}
function ce(t) {
  return t();
}
function Q() {
  return /* @__PURE__ */ Object.create(null);
}
function B(t) {
  t.forEach(ce);
}
function ae(t) {
  return typeof t == "function";
}
function ve(t, e) {
  return t != t ? e == e : t !== e || t && typeof t == "object" || typeof t == "function";
}
function $e(t) {
  return Object.keys(t).length === 0;
}
function d(t, e) {
  t.appendChild(e);
}
function _e(t, e, s) {
  const n = xe(t);
  if (!n.getElementById(e)) {
    const l = v("style");
    l.id = e, l.textContent = s, we(n, l);
  }
}
function xe(t) {
  if (!t) return document;
  const e = t.getRootNode ? t.getRootNode() : t.ownerDocument;
  return e && /** @type {ShadowRoot} */
  e.host ? (
    /** @type {ShadowRoot} */
    e
  ) : t.ownerDocument;
}
function we(t, e) {
  return d(
    /** @type {Document} */
    t.head || t,
    e
  ), e.sheet;
}
function O(t, e, s) {
  t.insertBefore(e, s || null);
}
function j(t) {
  t.parentNode && t.parentNode.removeChild(t);
}
function ke(t, e) {
  for (let s = 0; s < t.length; s += 1)
    t[s] && t[s].d(e);
}
function v(t) {
  return document.createElement(t);
}
function S(t) {
  return document.createTextNode(t);
}
function E() {
  return S(" ");
}
function ye() {
  return S("");
}
function D(t, e, s, n) {
  return t.addEventListener(e, s, n), () => t.removeEventListener(e, s, n);
}
function h(t, e, s) {
  s == null ? t.removeAttribute(e) : t.getAttribute(e) !== s && t.setAttribute(e, s);
}
function Se(t) {
  return Array.from(t.childNodes);
}
function L(t, e) {
  e = "" + e, t.data !== e && (t.data = /** @type {string} */
  e);
}
function G(t, e) {
  t.value = e ?? "";
}
function X(t, e, s) {
  for (let n = 0; n < t.options.length; n += 1) {
    const l = t.options[n];
    if (l.__value === e) {
      l.selected = !0;
      return;
    }
  }
  (!s || e !== void 0) && (t.selectedIndex = -1);
}
function ze(t) {
  const e = t.querySelector(":checked");
  return e && e.__value;
}
function F(t, e, s) {
  t.classList.toggle(e, !!s);
}
function Ee(t, e, { bubbles: s = !1, cancelable: n = !1 } = {}) {
  return new CustomEvent(t, { detail: e, bubbles: s, cancelable: n });
}
function Ce(t) {
  const e = {};
  return t.childNodes.forEach(
    /** @param {Element} node */
    (s) => {
      e[s.slot || "default"] = !0;
    }
  ), e;
}
let I;
function T(t) {
  I = t;
}
function je() {
  if (!I) throw new Error("Function called outside component initialization");
  return I;
}
function Le() {
  const t = je();
  return (e, s, { cancelable: n = !1 } = {}) => {
    const l = t.$$.callbacks[e];
    if (l) {
      const i = Ee(
        /** @type {string} */
        e,
        s,
        { cancelable: n }
      );
      return l.slice().forEach((r) => {
        r.call(t, i);
      }), !i.defaultPrevented;
    }
    return !0;
  };
}
const A = [], Z = [];
let M = [];
const ee = [], Oe = /* @__PURE__ */ Promise.resolve();
let W = !1;
function De() {
  W || (W = !0, Oe.then(H));
}
function R(t) {
  M.push(t);
}
const V = /* @__PURE__ */ new Set();
let N = 0;
function H() {
  if (N !== 0)
    return;
  const t = I;
  do {
    try {
      for (; N < A.length; ) {
        const e = A[N];
        N++, T(e), Ne(e.$$);
      }
    } catch (e) {
      throw A.length = 0, N = 0, e;
    }
    for (T(null), A.length = 0, N = 0; Z.length; ) Z.pop()();
    for (let e = 0; e < M.length; e += 1) {
      const s = M[e];
      V.has(s) || (V.add(s), s());
    }
    M.length = 0;
  } while (A.length);
  for (; ee.length; )
    ee.pop()();
  W = !1, V.clear(), T(t);
}
function Ne(t) {
  if (t.fragment !== null) {
    t.update(), B(t.before_update);
    const e = t.dirty;
    t.dirty = [-1], t.fragment && t.fragment.p(t.ctx, e), t.after_update.forEach(R);
  }
}
function Ae(t) {
  const e = [], s = [];
  M.forEach((n) => t.indexOf(n) === -1 ? e.push(n) : s.push(n)), s.forEach((n) => n()), M = e;
}
const Fe = /* @__PURE__ */ new Set();
function Me(t, e) {
  t && t.i && (Fe.delete(t), t.i(e));
}
function te(t) {
  return (t == null ? void 0 : t.length) !== void 0 ? t : Array.from(t);
}
function Pe(t, e, s) {
  const { fragment: n, after_update: l } = t.$$;
  n && n.m(e, s), R(() => {
    const i = t.$$.on_mount.map(ce).filter(ae);
    t.$$.on_destroy ? t.$$.on_destroy.push(...i) : B(i), t.$$.on_mount = [];
  }), l.forEach(R);
}
function Be(t, e) {
  const s = t.$$;
  s.fragment !== null && (Ae(s.after_update), B(s.on_destroy), s.fragment && s.fragment.d(e), s.on_destroy = s.fragment = null, s.ctx = []);
}
function Te(t, e) {
  t.$$.dirty[0] === -1 && (A.push(t), De(), t.$$.dirty.fill(0)), t.$$.dirty[e / 31 | 0] |= 1 << e % 31;
}
function Ie(t, e, s, n, l, i, r = null, c = [-1]) {
  const g = I;
  T(t);
  const o = t.$$ = {
    fragment: null,
    ctx: [],
    // state
    props: i,
    update: P,
    not_equal: l,
    bound: Q(),
    // lifecycle
    on_mount: [],
    on_destroy: [],
    on_disconnect: [],
    before_update: [],
    after_update: [],
    context: new Map(e.context || (g ? g.$$.context : [])),
    // everything else
    callbacks: Q(),
    dirty: c,
    skip_bound: !1,
    root: e.target || g.$$.root
  };
  r && r(o.root);
  let a = !1;
  if (o.ctx = s ? s(t, e.props || {}, (u, p, ...$) => {
    const f = $.length ? $[0] : p;
    return o.ctx && l(o.ctx[u], o.ctx[u] = f) && (!o.skip_bound && o.bound[u] && o.bound[u](f), a && Te(t, u)), p;
  }) : [], o.update(), a = !0, B(o.before_update), o.fragment = n ? n(o.ctx) : !1, e.target) {
    if (e.hydrate) {
      const u = Se(e.target);
      o.fragment && o.fragment.l(u), u.forEach(j);
    } else
      o.fragment && o.fragment.c();
    e.intro && Me(t.$$.fragment), Pe(t, e.target, e.anchor), H();
  }
  T(g);
}
let ge;
typeof HTMLElement == "function" && (ge = class extends HTMLElement {
  constructor(e, s, n) {
    super();
    /** The Svelte component constructor */
    C(this, "$$ctor");
    /** Slots */
    C(this, "$$s");
    /** The Svelte component instance */
    C(this, "$$c");
    /** Whether or not the custom element is connected */
    C(this, "$$cn", !1);
    /** Component props data */
    C(this, "$$d", {});
    /** `true` if currently in the process of reflecting component props back to attributes */
    C(this, "$$r", !1);
    /** @type {Record<string, CustomElementPropDefinition>} Props definition (name, reflected, type etc) */
    C(this, "$$p_d", {});
    /** @type {Record<string, Function[]>} Event listeners */
    C(this, "$$l", {});
    /** @type {Map<Function, Function>} Event listener unsubscribe functions */
    C(this, "$$l_u", /* @__PURE__ */ new Map());
    this.$$ctor = e, this.$$s = s, n && this.attachShadow({ mode: "open" });
  }
  addEventListener(e, s, n) {
    if (this.$$l[e] = this.$$l[e] || [], this.$$l[e].push(s), this.$$c) {
      const l = this.$$c.$on(e, s);
      this.$$l_u.set(s, l);
    }
    super.addEventListener(e, s, n);
  }
  removeEventListener(e, s, n) {
    if (super.removeEventListener(e, s, n), this.$$c) {
      const l = this.$$l_u.get(s);
      l && (l(), this.$$l_u.delete(s));
    }
    if (this.$$l[e]) {
      const l = this.$$l[e].indexOf(s);
      l >= 0 && this.$$l[e].splice(l, 1);
    }
  }
  async connectedCallback() {
    if (this.$$cn = !0, !this.$$c) {
      let e = function(i) {
        return () => {
          let r;
          return {
            c: function() {
              r = v("slot"), i !== "default" && h(r, "name", i);
            },
            /**
             * @param {HTMLElement} target
             * @param {HTMLElement} [anchor]
             */
            m: function(o, a) {
              O(o, r, a);
            },
            d: function(o) {
              o && j(r);
            }
          };
        };
      };
      if (await Promise.resolve(), !this.$$cn || this.$$c)
        return;
      const s = {}, n = Ce(this);
      for (const i of this.$$s)
        i in n && (s[i] = [e(i)]);
      for (const i of this.attributes) {
        const r = this.$$g_p(i.name);
        r in this.$$d || (this.$$d[r] = J(r, i.value, this.$$p_d, "toProp"));
      }
      for (const i in this.$$p_d)
        !(i in this.$$d) && this[i] !== void 0 && (this.$$d[i] = this[i], delete this[i]);
      this.$$c = new this.$$ctor({
        target: this.shadowRoot || this,
        props: {
          ...this.$$d,
          $$slots: s,
          $$scope: {
            ctx: []
          }
        }
      });
      const l = () => {
        this.$$r = !0;
        for (const i in this.$$p_d)
          if (this.$$d[i] = this.$$c.$$.ctx[this.$$c.$$.props[i]], this.$$p_d[i].reflect) {
            const r = J(
              i,
              this.$$d[i],
              this.$$p_d,
              "toAttribute"
            );
            r == null ? this.removeAttribute(this.$$p_d[i].attribute || i) : this.setAttribute(this.$$p_d[i].attribute || i, r);
          }
        this.$$r = !1;
      };
      this.$$c.$$.after_update.push(l), l();
      for (const i in this.$$l)
        for (const r of this.$$l[i]) {
          const c = this.$$c.$on(i, r);
          this.$$l_u.set(r, c);
        }
      this.$$l = {};
    }
  }
  // We don't need this when working within Svelte code, but for compatibility of people using this outside of Svelte
  // and setting attributes through setAttribute etc, this is helpful
  attributeChangedCallback(e, s, n) {
    var l;
    this.$$r || (e = this.$$g_p(e), this.$$d[e] = J(e, n, this.$$p_d, "toProp"), (l = this.$$c) == null || l.$set({ [e]: this.$$d[e] }));
  }
  disconnectedCallback() {
    this.$$cn = !1, Promise.resolve().then(() => {
      !this.$$cn && this.$$c && (this.$$c.$destroy(), this.$$c = void 0);
    });
  }
  $$g_p(e) {
    return Object.keys(this.$$p_d).find(
      (s) => this.$$p_d[s].attribute === e || !this.$$p_d[s].attribute && s.toLowerCase() === e
    ) || e;
  }
});
function J(t, e, s, n) {
  var i;
  const l = (i = s[t]) == null ? void 0 : i.type;
  if (e = l === "Boolean" && typeof e != "boolean" ? e != null : e, !n || !s[t])
    return e;
  if (n === "toAttribute")
    switch (l) {
      case "Object":
      case "Array":
        return e == null ? null : JSON.stringify(e);
      case "Boolean":
        return e ? "" : null;
      case "Number":
        return e ?? null;
      default:
        return e;
    }
  else
    switch (l) {
      case "Object":
      case "Array":
        return e && JSON.parse(e);
      case "Boolean":
        return e;
      case "Number":
        return e != null ? +e : e;
      default:
        return e;
    }
}
function Je(t, e, s, n, l, i) {
  let r = class extends ge {
    constructor() {
      super(t, s, l), this.$$p_d = e;
    }
    static get observedAttributes() {
      return Object.keys(e).map(
        (c) => (e[c].attribute || c).toLowerCase()
      );
    }
  };
  return Object.keys(e).forEach((c) => {
    Object.defineProperty(r.prototype, c, {
      get() {
        return this.$$c && c in this.$$c ? this.$$c[c] : this.$$d[c];
      },
      set(g) {
        var o;
        g = J(c, g, e), this.$$d[c] = g, (o = this.$$c) == null || o.$set({ [c]: g });
      }
    });
  }), n.forEach((c) => {
    Object.defineProperty(r.prototype, c, {
      get() {
        var g;
        return (g = this.$$c) == null ? void 0 : g[c];
      }
    });
  }), t.element = /** @type {any} */
  r, r;
}
class Re {
  constructor() {
    /**
     * ### PRIVATE API
     *
     * Do not use, may change at any time
     *
     * @type {any}
     */
    C(this, "$$");
    /**
     * ### PRIVATE API
     *
     * Do not use, may change at any time
     *
     * @type {any}
     */
    C(this, "$$set");
  }
  /** @returns {void} */
  $destroy() {
    Be(this, 1), this.$destroy = P;
  }
  /**
   * @template {Extract<keyof Events, string>} K
   * @param {K} type
   * @param {((e: Events[K]) => void) | null | undefined} callback
   * @returns {() => void}
   */
  $on(e, s) {
    if (!ae(s))
      return P;
    const n = this.$$.callbacks[e] || (this.$$.callbacks[e] = []);
    return n.push(s), () => {
      const l = n.indexOf(s);
      l !== -1 && n.splice(l, 1);
    };
  }
  /**
   * @param {Partial<Props>} props
   * @returns {void}
   */
  $set(e) {
    this.$$set && !$e(e) && (this.$$.skip_bound = !0, this.$$set(e), this.$$.skip_bound = !1);
  }
}
const He = "4";
typeof window < "u" && (window.__svelte || (window.__svelte = { v: /* @__PURE__ */ new Set() })).v.add(He);
function Ue(t) {
  _e(t, "svelte-bgei8g", ":host{display:block;position:relative}.uploader-container.svelte-bgei8g.svelte-bgei8g{background:rgba(20, 20, 30, 0.8);border:2px solid rgba(139, 0, 139, 0.3);border-radius:12px;padding:24px;position:relative;backdrop-filter:blur(10px)}.microfrontend-badge.svelte-bgei8g.svelte-bgei8g{position:absolute;top:12px;right:12px;display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:6px;font-size:11px;font-weight:600;backdrop-filter:blur(10px);cursor:help;transition:all 0.3s ease;z-index:100;background:rgba(255, 62, 0, 0.15);border:1px solid rgba(255, 62, 0, 0.4);color:#ff3e00}.microfrontend-badge.svelte-bgei8g.svelte-bgei8g:hover{transform:scale(1.1);box-shadow:0 4px 12px rgba(255, 62, 0, 0.3)}.framework-icon.svelte-bgei8g.svelte-bgei8g{width:16px;height:16px;flex-shrink:0}.mode-selector.svelte-bgei8g.svelte-bgei8g{display:flex;gap:12px;margin-bottom:20px}.mode-btn.svelte-bgei8g.svelte-bgei8g{flex:1;padding:12px 24px;background:rgba(139, 0, 139, 0.2);border:2px solid rgba(139, 0, 139, 0.3);border-radius:8px;color:#c8a2c8;font-size:14px;font-weight:600;cursor:pointer;transition:all 0.3s ease}.mode-btn.svelte-bgei8g.svelte-bgei8g:hover{background:rgba(139, 0, 139, 0.3);border-color:rgba(139, 0, 139, 0.5)}.mode-btn.active.svelte-bgei8g.svelte-bgei8g{background:rgba(139, 0, 139, 0.4);border-color:#8b008b;color:#fff}.drop-zone.svelte-bgei8g.svelte-bgei8g{border:3px dashed rgba(139, 0, 139, 0.3);border-radius:12px;padding:40px;text-align:center;transition:all 0.3s ease;background:rgba(0, 0, 0, 0.2);min-height:200px;display:flex;align-items:center;justify-content:center}.drop-zone.dragging.svelte-bgei8g.svelte-bgei8g{border-color:#8b008b;background:rgba(139, 0, 139, 0.1);transform:scale(1.02)}#file-input.svelte-bgei8g.svelte-bgei8g{display:none}.drop-prompt.svelte-bgei8g.svelte-bgei8g{display:flex;flex-direction:column;align-items:center;gap:12px}.upload-icon.svelte-bgei8g.svelte-bgei8g{font-size:48px;opacity:0.6}.drop-text.svelte-bgei8g.svelte-bgei8g{font-size:18px;color:#c8a2c8;margin:0}.or-text.svelte-bgei8g.svelte-bgei8g{font-size:14px;color:#888;margin:0}.browse-btn.svelte-bgei8g.svelte-bgei8g{padding:12px 32px;background:linear-gradient(135deg, #8b008b, #4b0082);border:none;border-radius:8px;color:white;font-size:16px;font-weight:600;cursor:pointer;transition:all 0.3s ease}.browse-btn.svelte-bgei8g.svelte-bgei8g:hover{transform:translateY(-2px);box-shadow:0 6px 20px rgba(139, 0, 139, 0.4)}.supported-text.svelte-bgei8g.svelte-bgei8g{font-size:12px;color:#888;margin:8px 0 0 0}.file-info.svelte-bgei8g.svelte-bgei8g{display:flex;align-items:center;gap:16px;padding:20px;background:rgba(139, 0, 139, 0.1);border-radius:8px;width:100%}.file-icon.svelte-bgei8g.svelte-bgei8g{font-size:32px}.file-details.svelte-bgei8g.svelte-bgei8g{flex:1;text-align:left}.file-name.svelte-bgei8g.svelte-bgei8g{font-size:16px;font-weight:600;color:#fff;margin-bottom:4px}.file-meta.svelte-bgei8g.svelte-bgei8g{font-size:14px;color:#888}.clear-btn.svelte-bgei8g.svelte-bgei8g{padding:8px 12px;background:rgba(255, 0, 0, 0.2);border:1px solid rgba(255, 0, 0, 0.3);border-radius:6px;color:#ff6b6b;cursor:pointer;transition:all 0.3s ease}.clear-btn.svelte-bgei8g.svelte-bgei8g:hover{background:rgba(255, 0, 0, 0.3)}.sample-selector.svelte-bgei8g.svelte-bgei8g{display:flex;flex-direction:column;gap:16px}.sample-label.svelte-bgei8g.svelte-bgei8g{font-size:16px;color:#c8a2c8;font-weight:600}.sample-dropdown.svelte-bgei8g.svelte-bgei8g{padding:12px 16px;background:rgba(0, 0, 0, 0.4);border:2px solid rgba(139, 0, 139, 0.3);border-radius:8px;color:#fff;font-size:14px;cursor:pointer;transition:all 0.3s ease}.sample-dropdown.svelte-bgei8g.svelte-bgei8g:hover{border-color:rgba(139, 0, 139, 0.5)}.sample-dropdown.svelte-bgei8g.svelte-bgei8g:focus{outline:none;border-color:#8b008b}.sample-preview.svelte-bgei8g.svelte-bgei8g{padding:20px;background:rgba(139, 0, 139, 0.1);border:1px solid rgba(139, 0, 139, 0.3);border-radius:8px}.sample-preview.svelte-bgei8g h4.svelte-bgei8g{margin:0 0 8px 0;color:#fff;font-size:18px}.sample-description.svelte-bgei8g.svelte-bgei8g{margin:0 0 12px 0;color:#c8a2c8;font-size:14px;line-height:1.5}.sample-meta.svelte-bgei8g.svelte-bgei8g{display:flex;gap:8px}.badge.svelte-bgei8g.svelte-bgei8g{padding:4px 12px;background:rgba(139, 0, 139, 0.3);border:1px solid rgba(139, 0, 139, 0.5);border-radius:4px;font-size:12px;color:#c8a2c8;font-weight:600}.badge.issue.svelte-bgei8g.svelte-bgei8g{background:rgba(255, 140, 0, 0.2);border-color:rgba(255, 140, 0, 0.4);color:#ffa500}.error-message.svelte-bgei8g.svelte-bgei8g{margin-top:16px;padding:12px 16px;background:rgba(255, 0, 0, 0.1);border:1px solid rgba(255, 0, 0, 0.3);border-radius:8px;color:#ff6b6b;font-size:14px;display:flex;align-items:center;gap:8px}.error-icon.svelte-bgei8g.svelte-bgei8g{font-size:18px}");
}
function q(t) {
  const e = t.slice(), s = (
    /*parsedSamples*/
    e[0].find((n) => n.id === /*selectedSampleId*/
    e[1])
  );
  return e[23] = s, e;
}
function se(t, e, s) {
  const n = t.slice();
  return n[23] = e[s], n;
}
function Ve(t) {
  let e, s, n, l, i, r, c, g, o = te(
    /*parsedSamples*/
    t[0]
  ), a = [];
  for (let p = 0; p < o.length; p += 1)
    a[p] = ne(se(t, o, p));
  let u = (
    /*selectedSampleId*/
    t[1] && le(q(t))
  );
  return {
    c() {
      e = v("div"), s = v("label"), s.textContent = "Select a sample code to analyze:", n = E(), l = v("select"), i = v("option"), i.textContent = "-- Choose a sample --";
      for (let p = 0; p < a.length; p += 1)
        a[p].c();
      r = E(), u && u.c(), h(s, "for", "sample-select"), h(s, "class", "sample-label svelte-bgei8g"), i.__value = "", G(i, i.__value), h(l, "id", "sample-select"), h(l, "class", "sample-dropdown svelte-bgei8g"), /*selectedSampleId*/
      t[1] === void 0 && R(() => (
        /*select_change_handler*/
        t[17].call(l)
      )), h(e, "class", "sample-selector svelte-bgei8g");
    },
    m(p, $) {
      O(p, e, $), d(e, s), d(e, n), d(e, l), d(l, i);
      for (let f = 0; f < a.length; f += 1)
        a[f] && a[f].m(l, null);
      X(
        l,
        /*selectedSampleId*/
        t[1],
        !0
      ), d(e, r), u && u.m(e, null), c || (g = D(
        l,
        "change",
        /*select_change_handler*/
        t[17]
      ), c = !0);
    },
    p(p, $) {
      if ($ & /*parsedSamples*/
      1) {
        o = te(
          /*parsedSamples*/
          p[0]
        );
        let f;
        for (f = 0; f < o.length; f += 1) {
          const m = se(p, o, f);
          a[f] ? a[f].p(m, $) : (a[f] = ne(m), a[f].c(), a[f].m(l, null));
        }
        for (; f < a.length; f += 1)
          a[f].d(1);
        a.length = o.length;
      }
      $ & /*selectedSampleId, parsedSamples*/
      3 && X(
        l,
        /*selectedSampleId*/
        p[1]
      ), /*selectedSampleId*/
      p[1] ? u ? u.p(q(p), $) : (u = le(q(p)), u.c(), u.m(e, null)) : u && (u.d(1), u = null);
    },
    d(p) {
      p && j(e), ke(a, p), u && u.d(), c = !1, g();
    }
  };
}
function qe(t) {
  let e, s, n, l, i;
  function r(o, a) {
    return (
      /*selectedFile*/
      o[2] ? We : Ge
    );
  }
  let c = r(t), g = c(t);
  return {
    c() {
      e = v("div"), s = v("input"), n = E(), g.c(), h(s, "type", "file"), h(s, "id", "file-input"), h(s, "accept", ".py,.js,.ts,.java,.c,.cpp,.cc,.cxx,.rs,.go"), h(s, "class", "svelte-bgei8g"), h(e, "class", "drop-zone svelte-bgei8g"), h(e, "role", "button"), h(e, "tabindex", "0"), F(
        e,
        "dragging",
        /*isDragging*/
        t[3]
      );
    },
    m(o, a) {
      O(o, e, a), d(e, s), d(e, n), g.m(e, null), l || (i = [
        D(
          s,
          "change",
          /*handleFileSelect*/
          t[10]
        ),
        D(
          e,
          "dragover",
          /*handleDragOver*/
          t[7]
        ),
        D(
          e,
          "dragleave",
          /*handleDragLeave*/
          t[8]
        ),
        D(
          e,
          "drop",
          /*handleDrop*/
          t[9]
        )
      ], l = !0);
    },
    p(o, a) {
      c === (c = r(o)) && g ? g.p(o, a) : (g.d(1), g = c(o), g && (g.c(), g.m(e, null))), a & /*isDragging*/
      8 && F(
        e,
        "dragging",
        /*isDragging*/
        o[3]
      );
    },
    d(o) {
      o && j(e), g.d(), l = !1, B(i);
    }
  };
}
function ne(t) {
  let e, s = (
    /*sample*/
    t[23].title + ""
  ), n, l, i = (
    /*sample*/
    t[23].language + ""
  ), r, c, g;
  return {
    c() {
      e = v("option"), n = S(s), l = S(" ("), r = S(i), c = S(`)
          `), e.__value = g = /*sample*/
      t[23].id, G(e, e.__value);
    },
    m(o, a) {
      O(o, e, a), d(e, n), d(e, l), d(e, r), d(e, c);
    },
    p(o, a) {
      a & /*parsedSamples*/
      1 && s !== (s = /*sample*/
      o[23].title + "") && L(n, s), a & /*parsedSamples*/
      1 && i !== (i = /*sample*/
      o[23].language + "") && L(r, i), a & /*parsedSamples*/
      1 && g !== (g = /*sample*/
      o[23].id) && (e.__value = g, G(e, e.__value));
    },
    d(o) {
      o && j(e);
    }
  };
}
function le(t) {
  let e, s = (
    /*sample*/
    t[23] && ie(t)
  );
  return {
    c() {
      s && s.c(), e = ye();
    },
    m(n, l) {
      s && s.m(n, l), O(n, e, l);
    },
    p(n, l) {
      /*sample*/
      n[23] ? s ? s.p(n, l) : (s = ie(n), s.c(), s.m(e.parentNode, e)) : s && (s.d(1), s = null);
    },
    d(n) {
      n && j(e), s && s.d(n);
    }
  };
}
function ie(t) {
  let e, s, n = (
    /*sample*/
    t[23].title + ""
  ), l, i, r, c = (
    /*sample*/
    t[23].description + ""
  ), g, o, a, u, p = (
    /*sample*/
    t[23].language + ""
  ), $, f, m, _ = (
    /*sample*/
    t[23].issue_type + ""
  ), y;
  return {
    c() {
      e = v("div"), s = v("h4"), l = S(n), i = E(), r = v("p"), g = S(c), o = E(), a = v("div"), u = v("span"), $ = S(p), f = E(), m = v("span"), y = S(_), h(s, "class", "svelte-bgei8g"), h(r, "class", "sample-description svelte-bgei8g"), h(u, "class", "badge svelte-bgei8g"), h(m, "class", "badge issue svelte-bgei8g"), h(a, "class", "sample-meta svelte-bgei8g"), h(e, "class", "sample-preview svelte-bgei8g");
    },
    m(x, z) {
      O(x, e, z), d(e, s), d(s, l), d(e, i), d(e, r), d(r, g), d(e, o), d(e, a), d(a, u), d(u, $), d(a, f), d(a, m), d(m, y);
    },
    p(x, z) {
      z & /*parsedSamples, selectedSampleId*/
      3 && n !== (n = /*sample*/
      x[23].title + "") && L(l, n), z & /*parsedSamples, selectedSampleId*/
      3 && c !== (c = /*sample*/
      x[23].description + "") && L(g, c), z & /*parsedSamples, selectedSampleId*/
      3 && p !== (p = /*sample*/
      x[23].language + "") && L($, p), z & /*parsedSamples, selectedSampleId*/
      3 && _ !== (_ = /*sample*/
      x[23].issue_type + "") && L(y, _);
    },
    d(x) {
      x && j(e);
    }
  };
}
function Ge(t) {
  let e;
  return {
    c() {
      e = v("div"), e.innerHTML = '<span class="upload-icon svelte-bgei8g">📤</span> <p class="drop-text svelte-bgei8g">Drag &amp; drop your code file here</p> <p class="or-text svelte-bgei8g">or</p> <label for="file-input" class="browse-btn svelte-bgei8g">Browse Files</label> <p class="supported-text svelte-bgei8g">Supported: Python, JavaScript, TypeScript, Java, C, C++, Rust, Go</p>', h(e, "class", "drop-prompt svelte-bgei8g");
    },
    m(s, n) {
      O(s, e, n);
    },
    p: P,
    d(s) {
      s && j(e);
    }
  };
}
function We(t) {
  let e, s, n, l, i, r = (
    /*selectedFile*/
    t[2].name + ""
  ), c, g, o, a = re(
    /*selectedFile*/
    t[2].size
  ) + "", u, p, $, f, m, _, y;
  return {
    c() {
      e = v("div"), s = v("span"), s.textContent = "📄", n = E(), l = v("div"), i = v("div"), c = S(r), g = E(), o = v("div"), u = S(a), p = S(" • "), $ = S(
        /*detectedLanguage*/
        t[6]
      ), f = E(), m = v("button"), m.textContent = "✕", h(s, "class", "file-icon svelte-bgei8g"), h(i, "class", "file-name svelte-bgei8g"), h(o, "class", "file-meta svelte-bgei8g"), h(l, "class", "file-details svelte-bgei8g"), h(m, "class", "clear-btn svelte-bgei8g"), h(e, "class", "file-info svelte-bgei8g");
    },
    m(x, z) {
      O(x, e, z), d(e, s), d(e, n), d(e, l), d(l, i), d(i, c), d(l, g), d(l, o), d(o, u), d(o, p), d(o, $), d(e, f), d(e, m), _ || (y = D(
        m,
        "click",
        /*click_handler_2*/
        t[16]
      ), _ = !0);
    },
    p(x, z) {
      z & /*selectedFile*/
      4 && r !== (r = /*selectedFile*/
      x[2].name + "") && L(c, r), z & /*selectedFile*/
      4 && a !== (a = re(
        /*selectedFile*/
        x[2].size
      ) + "") && L(u, a), z & /*detectedLanguage*/
      64 && L(
        $,
        /*detectedLanguage*/
        x[6]
      );
    },
    d(x) {
      x && j(e), _ = !1, y();
    }
  };
}
function oe(t) {
  let e, s, n, l;
  return {
    c() {
      e = v("div"), s = v("span"), s.textContent = "⚠️", n = E(), l = S(
        /*error*/
        t[4]
      ), h(s, "class", "error-icon svelte-bgei8g"), h(e, "class", "error-message svelte-bgei8g");
    },
    m(i, r) {
      O(i, e, r), d(e, s), d(e, n), d(e, l);
    },
    p(i, r) {
      r & /*error*/
      16 && L(
        l,
        /*error*/
        i[4]
      );
    },
    d(i) {
      i && j(e);
    }
  };
}
function Ye(t) {
  let e, s, n, l, i, r, c, g, o, a, u;
  function p(_, y) {
    return (
      /*mode*/
      _[5] === "upload" ? qe : Ve
    );
  }
  let $ = p(t), f = $(t), m = (
    /*error*/
    t[4] && oe(t)
  );
  return {
    c() {
      e = v("div"), s = v("div"), s.innerHTML = '<svg class="framework-icon svelte-bgei8g" viewBox="0 0 98.1 118" xmlns="http://www.w3.org/2000/svg"><path fill="#ff3e00" d="M91.8 15.6C80.9-.1 59.2-4.7 43.6 5.2L16.1 22.8C8.6 27.5 3.4 35.2 1.9 43.9c-1.3 7.3-.2 14.8 3.3 21.3-2.4 3.6-4 7.6-4.7 11.8-1.6 8.9.5 18.1 5.7 25.4 11 15.7 32.6 20.3 48.2 10.4l27.5-17.5c7.5-4.7 12.7-12.4 14.2-21.1 1.3-7.3.2-14.8-3.3-21.3 2.4-3.6 4-7.6 4.7-11.8 1.7-9-.4-18.2-5.7-25.5"></path><path fill="#fff" d="M40.9 103.9c-8.9 2.3-18.2-1.2-23.4-8.7-3.2-4.4-4.4-9.9-3.5-15.3.2-.9.4-1.7.6-2.6l.5-1.6 1.4 1c3.3 2.4 6.9 4.2 10.8 5.4l1 .3-.1 1c-.1 1.4.3 2.9 1.1 4.1 1.6 2.3 4.4 3.4 7.1 2.7.6-.2 1.2-.4 1.7-.7L65.5 72c1.4-.9 2.3-2.2 2.6-3.8.3-1.6-.1-3.3-1-4.6-1.6-2.3-4.4-3.3-7.1-2.6-.6.2-1.2.4-1.7.7l-10.5 6.7c-1.7 1.1-3.6 1.9-5.6 2.4-8.9 2.3-18.2-1.2-23.4-8.7-3.1-4.4-4.4-9.9-3.4-15.3.9-5.2 4.1-9.9 8.6-12.7l27.5-17.5c1.7-1.1 3.6-1.9 5.6-2.5 8.9-2.3 18.2 1.2 23.4 8.7 3.2 4.4 4.4 9.9 3.5 15.3-.2.9-.4 1.7-.7 2.6l-.5 1.6-1.4-1c-3.3-2.4-6.9-4.2-10.8-5.4l-1-.3.1-1c.1-1.4-.3-2.9-1.1-4.1-1.6-2.3-4.4-3.3-7.1-2.6-.6.2-1.2.4-1.7.7L32.4 46.1c-1.4.9-2.3 2.2-2.6 3.8s.1 3.3 1 4.6c1.6 2.3 4.4 3.3 7.1 2.6.6-.2 1.2-.4 1.7-.7l10.5-6.7c1.7-1.1 3.6-1.9 5.6-2.5 8.9-2.3 18.2 1.2 23.4 8.7 3.2 4.4 4.4 9.9 3.5 15.3-.9 5.2-4.1 9.9-8.6 12.7l-27.5 17.5c-1.7 1.1-3.6 1.9-5.6 2.5"></path></svg> <span class="framework-name">Svelte</span>', n = E(), l = v("div"), i = v("button"), i.textContent = "Upload File", r = E(), c = v("button"), c.textContent = "Try Sample Code", g = E(), f.c(), o = E(), m && m.c(), h(s, "class", "microfrontend-badge svelte svelte-bgei8g"), h(s, "title", "This uploader is built with Svelte 4 and compiled to a Web Component"), h(i, "class", "mode-btn svelte-bgei8g"), F(
        i,
        "active",
        /*mode*/
        t[5] === "upload"
      ), h(c, "class", "mode-btn svelte-bgei8g"), F(
        c,
        "active",
        /*mode*/
        t[5] === "sample"
      ), h(l, "class", "mode-selector svelte-bgei8g"), h(e, "class", "uploader-container svelte-bgei8g");
    },
    m(_, y) {
      O(_, e, y), d(e, s), d(e, n), d(e, l), d(l, i), d(l, r), d(l, c), d(e, g), f.m(e, null), d(e, o), m && m.m(e, null), a || (u = [
        D(
          i,
          "click",
          /*click_handler*/
          t[14]
        ),
        D(
          c,
          "click",
          /*click_handler_1*/
          t[15]
        )
      ], a = !0);
    },
    p(_, [y]) {
      y & /*mode*/
      32 && F(
        i,
        "active",
        /*mode*/
        _[5] === "upload"
      ), y & /*mode*/
      32 && F(
        c,
        "active",
        /*mode*/
        _[5] === "sample"
      ), $ === ($ = p(_)) && f ? f.p(_, y) : (f.d(1), f = $(_), f && (f.c(), f.m(e, o))), /*error*/
      _[4] ? m ? m.p(_, y) : (m = oe(_), m.c(), m.m(e, null)) : m && (m.d(1), m = null);
    },
    i: P,
    o: P,
    d(_) {
      _ && j(e), f.d(), m && m.d(), a = !1, B(u);
    }
  };
}
function re(t) {
  return `${(t / 1024 / 1024).toFixed(2)} MB`;
}
function Ke(t, e, s) {
  let { samples: n = "[]" } = e, { maxSize: l = 10 * 1024 * 1024 } = e;
  const i = Le();
  let r = [], c = null, g = !1, o = "", a = "upload", u = "", p = "";
  const $ = {
    py: "python",
    js: "javascript",
    ts: "typescript",
    java: "java",
    c: "c",
    cpp: "cpp",
    cc: "cpp",
    cxx: "cpp",
    rs: "rust",
    go: "go"
  };
  function f(b) {
    var k;
    const w = ((k = b.split(".").pop()) == null ? void 0 : k.toLowerCase()) || "";
    return $[w] || "unknown";
  }
  function m(b) {
    var k;
    if (b.size > l)
      return `File size exceeds ${(l / 1024 / 1024).toFixed(0)}MB limit`;
    const w = ((k = b.name.split(".").pop()) == null ? void 0 : k.toLowerCase()) || "";
    return Object.keys($).includes(w) ? "" : "Unsupported file type. Please upload a code file (.py, .js, .ts, .java, .c, .cpp, .rs, .go)";
  }
  function _(b) {
    b.preventDefault(), s(3, g = !0);
  }
  function y(b) {
    b.preventDefault(), s(3, g = !1);
  }
  async function x(b) {
    var k;
    b.preventDefault(), s(3, g = !1), s(4, o = "");
    const w = (k = b.dataTransfer) == null ? void 0 : k.files;
    w && w.length > 0 && await Y(w[0]);
  }
  async function z(b) {
    const k = b.target.files;
    k && k.length > 0 && await Y(k[0]);
  }
  async function Y(b) {
    s(4, o = "");
    const w = m(b);
    if (w) {
      s(4, o = w);
      return;
    }
    s(2, c = b), s(6, p = f(b.name));
    try {
      const k = await b.text(), K = {
        file: b,
        filename: b.name,
        language: p,
        code: k
      };
      i("code-uploaded", K);
      const be = new CustomEvent(
        "code-uploaded",
        {
          detail: K,
          bubbles: !0,
          composed: !0
        }
      );
      window.dispatchEvent(be);
    } catch (k) {
      s(4, o = "Failed to read file"), console.error("File read error:", k);
    }
  }
  function U(b) {
    s(5, a = b), s(4, o = ""), s(2, c = null), s(1, u = "");
  }
  const de = () => U("upload"), ue = () => U("sample"), fe = () => {
    s(2, c = null);
  };
  function pe() {
    u = ze(this), s(1, u), s(0, r), s(12, n);
  }
  return t.$$set = (b) => {
    "samples" in b && s(12, n = b.samples), "maxSize" in b && s(13, l = b.maxSize);
  }, t.$$.update = () => {
    if (t.$$.dirty & /*samples, parsedSamples*/
    4097)
      try {
        s(0, r = typeof n == "string" ? JSON.parse(n) : n), console.log("Parsed samples:", r);
      } catch {
        s(0, r = []);
      }
    if (t.$$.dirty & /*selectedSampleId, parsedSamples*/
    3 && u && r.length > 0) {
      console.log("Selected sample ID changed:", u);
      const b = r.find((w) => String(w.id) === String(u));
      if (b)
        if (console.log("Sample found:", b), s(4, o = ""), s(2, c = null), b.code_content) {
          const w = {
            filename: b.title,
            language: b.language,
            code: b.code_content
          };
          console.log("Dispatching sample-selected event:", w);
          const k = new CustomEvent(
            "sample-selected",
            {
              detail: w,
              bubbles: !0,
              composed: !0
            }
          );
          window.dispatchEvent(k);
        } else
          s(4, o = "Sample code content is missing"), console.error("Sample missing code_content:", b);
      else
        console.error("Sample not found for id:", u, "Available IDs:", r.map((w) => w.id));
    }
  }, [
    r,
    u,
    c,
    g,
    o,
    a,
    p,
    _,
    y,
    x,
    z,
    U,
    n,
    l,
    de,
    ue,
    fe,
    pe
  ];
}
class Qe extends Re {
  constructor(e) {
    super(), Ie(this, e, Ke, Ye, ve, { samples: 12, maxSize: 13 }, Ue);
  }
  get samples() {
    return this.$$.ctx[12];
  }
  set samples(e) {
    this.$$set({ samples: e }), H();
  }
  get maxSize() {
    return this.$$.ctx[13];
  }
  set maxSize(e) {
    this.$$set({ maxSize: e }), H();
  }
}
customElements.define("svelte-uploader", Je(Qe, { samples: {}, maxSize: {} }, [], [], !0));
export {
  Qe as default
};
