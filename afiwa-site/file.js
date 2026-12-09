/* ==========================================================
   AFIWA Nettoyage : interactions
   - ombre du header au scroll
   - menu burger mobile
   - sélection d'un domaine + catalogue (recherche, liste réduite sur mobile)
   - validation du formulaire de devis
   ========================================================== */

(function () {
  "use strict";

  /* ---------- Utilitaires ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
  const normalize = (str) =>
    str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const onMq = (mq, fn) =>
    mq.addEventListener ? mq.addEventListener("change", fn) : mq.addListener(fn);

  /* ---------- Année du footer ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Header : ombre au scroll ---------- */
  const header = $(".header");
  const onScroll = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 10);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menu burger ---------- */
  const burger = $(".burger");
  const nav = $("#nav");
  const mqDesktop = window.matchMedia("(min-width: 961px)");

  const setMenu = (open) => {
    if (!burger || !nav) return;
    burger.classList.toggle("is-active", open);
    nav.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    document.body.style.overflow = open ? "hidden" : "";
  };

  if (burger && nav) {
    burger.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));

    // Fermer le menu quand on clique sur un lien
    $$("a", nav).forEach((link) => link.addEventListener("click", () => setMenu(false)));

    // Fermer avec la touche Échap
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setMenu(false);
        burger.focus();
      }
    });

    // Revenir à l'état normal si on repasse en grand écran
    onMq(mqDesktop, (e) => {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------- Services : sélection d'un domaine + catalogue ---------- */
  const cards = $$(".service[data-domain]");
  const panels = $$(".catalog__panel");
  const catalog = $("#catalogue");
  const mqMobile = window.matchMedia("(max-width: 760px)");
  const COLLAPSE_LIMIT = 6; // nombre de prestations visibles par groupe sur téléphone
  const states = new Map();

  panels.forEach((panel) => {
    const items = $$("li", panel);
    const card = cards.find((c) => c.dataset.domain === panel.dataset.domain);

    const st = {
      input: $('input[type="search"]', panel),
      items,
      groups: $$(".group", panel),
      count: $(".catalog__count", panel),
      empty: $(".catalog__empty", panel),
      more: $(".catalog__more", panel),
      total: items.length,
      expanded: false,
    };
    states.set(panel, st);

    // Nombre de prestations affiché sur la carte
    const countEl = card && $("[data-count]", card);
    if (countEl) countEl.textContent = plural(st.total, "prestation");

    st.input.addEventListener("input", () => render(panel));
    st.more.addEventListener("click", () => {
      st.expanded = !st.expanded;
      render(panel);
    });
  });

  /**
   * Met à jour un catalogue : filtre de recherche, compteur,
   * message "aucun résultat" et réduction de la liste sur téléphone.
   */
  function render(panel) {
    const st = states.get(panel);
    if (!st) return;

    const q = normalize(st.input.value);

    let visible = 0;
    st.items.forEach((li) => {
      const match = !q || normalize(li.textContent).includes(q);
      li.hidden = !match;
      if (match) visible++;
    });

    st.groups.forEach((group) => {
      group.hidden = !$$("li", group).some((li) => !li.hidden);
    });

    st.count.textContent = q
      ? `${plural(visible, "résultat")} sur ${st.total}`
      : plural(st.total, "prestation");
    st.empty.hidden = visible > 0;

    // Sur téléphone, la liste est réduite (sauf pendant une recherche)
    const collapsible = mqMobile.matches && !q && st.total > COLLAPSE_LIMIT;
    panel.dataset.collapsed = String(collapsible && !st.expanded);
    st.more.hidden = !collapsible;
    st.more.textContent = st.expanded
      ? "Réduire la liste"
      : `Voir toutes les prestations (${st.total})`;
    st.more.setAttribute("aria-expanded", String(st.expanded));
  }

  /**
   * Affiche le catalogue du domaine choisi (une seule liste à la fois).
   */
  function setActive(domain, { scroll = false } = {}) {
    cards.forEach((card) => {
      const on = card.dataset.domain === domain;
      card.classList.toggle("is-active", on);
      const btn = $(".service__btn", card);
      if (btn) btn.setAttribute("aria-pressed", String(on));
    });

    panels.forEach((panel) => {
      panel.hidden = panel.dataset.domain !== domain;
    });

    if (scroll && catalog) {
      catalog.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  cards.forEach((card) => {
    card.addEventListener("click", () => {
      setActive(card.dataset.domain, { scroll: true });
    });
  });

  // Recalcul de la liste réduite si on passe téléphone <-> ordinateur
  onMq(mqMobile, () => panels.forEach((panel) => render(panel)));

  // État initial
  const initial = cards.find((c) => c.classList.contains("is-active")) || cards[0];
  if (initial) setActive(initial.dataset.domain);
  panels.forEach((panel) => render(panel));

  /* ---------- Formulaire de devis ---------- */
  const form = $("#devis-form");
  if (!form) return;

  const successMsg = $(".form__success", form);
  const submitBtn = $('button[type="submit"]', form);
  const originalBtnText = submitBtn ? submitBtn.textContent : "";

  const PHONE_REGEX = /^(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}$/;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /**
   * Chaque règle renvoie un message d'erreur, ou "" si la valeur est correcte.
   */
  const rules = {
    nom: (el) => {
      const v = el.value.trim();
      if (!v) return "Merci d’indiquer votre nom.";
      if (v.length < 2) return "Votre nom doit contenir au moins 2 caractères.";
      return "";
    },
    telephone: (el) => {
      const v = el.value.trim();
      if (!v) return "Merci d’indiquer votre numéro de téléphone.";
      if (!PHONE_REGEX.test(v)) return "Numéro invalide (ex : 06 00 00 00 00).";
      return "";
    },
    email: (el) => {
      const v = el.value.trim();
      if (!v) return "Merci d’indiquer votre adresse email.";
      if (!EMAIL_REGEX.test(v)) return "Adresse email invalide.";
      return "";
    },
    message: (el) => {
      const v = el.value.trim();
      if (!v) return "Merci de décrire votre besoin.";
      if (v.length < 10) return "Votre message doit contenir au moins 10 caractères.";
      return "";
    },
    consent: (el) =>
      el.checked ? "" : "Merci d’accepter la politique de confidentialité pour continuer.",
  };

  const getFieldWrapper = (input) => input.closest(".field");

  const showError = (input, message) => {
    const wrapper = getFieldWrapper(input);
    if (!wrapper) return;
    const errorEl = $(".field__error", wrapper);
    if (message) {
      wrapper.classList.add("has-error");
      if (errorEl) errorEl.textContent = message;
      input.setAttribute("aria-invalid", "true");
    } else {
      wrapper.classList.remove("has-error");
      if (errorEl) errorEl.textContent = "";
      input.removeAttribute("aria-invalid");
    }
  };

  const validateField = (input) => {
    const rule = rules[input.name];
    if (!rule) return true;
    const message = rule(input);
    showError(input, message);
    return message === "";
  };

  // Validation à la sortie du champ, puis correction en direct une fois l'erreur affichée
  $$("input, textarea", form).forEach((input) => {
    input.addEventListener("blur", () => validateField(input));
    input.addEventListener("input", () => {
      if (getFieldWrapper(input)?.classList.contains("has-error")) validateField(input);
    });
    input.addEventListener("change", () => {
      if (input.type === "checkbox") validateField(input);
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    let firstInvalid = null;
    $$("input, textarea", form).forEach((input) => {
      const ok = validateField(input);
      if (!ok && !firstInvalid) firstInvalid = input;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Envoi en cours…";
    }

    try {
      await sendForm(new FormData(form));

      form.reset();
      if (successMsg) {
        successMsg.hidden = false;
        setTimeout(() => {
          successMsg.hidden = true;
        }, 8000);
      }
    } catch (err) {
      alert("Une erreur est survenue. Merci de réessayer ou de nous appeler au 06 05 58 72 58.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });

  /**
   * Envoi de la demande vers Google Sheets (voir GUIDE-DEMANDES.md).
   * Collez ci-dessous l'URL du script Google (elle se termine par /exec).
   */
  const FORM_ENDPOINT = "";

  async function sendForm(data) {
    if (!FORM_ENDPOINT) throw new Error("FORM_ENDPOINT n'est pas configuré");

    const res = await fetch(FORM_ENDPOINT, {
      method: "POST",
      body: new URLSearchParams(data),
    });
    const result = await res.json();
    if (!result.ok) throw new Error(result.error || "Envoi refusé");
    return result;
  }
})();
