/* ==========================================================
   AFIWA Nettoyage : interactions
   - ombre du header au scroll
   - menu burger mobile
   - liste des prestations dépliable dans chaque carte
   - validation du formulaire de devis
   ========================================================== */

(function () {
  "use strict";

  /* ---------- Utilitaires ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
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

  /* ---------- Services : liste des prestations dans chaque carte ---------- */
  $$(".service").forEach((card) => {
    const btn = $(".service__btn", card);
    const list = btn && document.getElementById(btn.getAttribute("aria-controls"));
    if (!btn || !list) return;
    const label = $("span", btn);

    btn.addEventListener("click", () => {
      const open = list.hidden;
      list.hidden = !open;
      card.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (label) label.textContent = open ? "Masquer les prestations" : "Voir les prestations";
      // En refermant une longue liste, on revient sur la carte
      if (!open && card.getBoundingClientRect().top < 0) {
        card.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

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
