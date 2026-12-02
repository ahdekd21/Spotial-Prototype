(() => {
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const resolveImg = (url) => {
    if (!url) return "";
    if (/^(https?:|data:|blob:)/.test(url)) return url;
    return window.SpotialCuration?.resolveAssetUrl ? window.SpotialCuration.resolveAssetUrl(url) : url;
  };

  function statusBarHtml(time, light) {
    return `
      <div class="vas-statusbar ${light ? "vas-statusbar--light" : ""}">
        <span class="vas-status-left">${esc(time || "3:10")}
          <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M11 1L1 5.4L5.5 6.8L6.9 11L11 1Z"/></svg>
        </span>
        <span class="vas-status-right">
          <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor" aria-hidden="true">
            <rect x="0" y="7" width="2.8" height="4" rx="0.8"/><rect x="4" y="5" width="2.8" height="6" rx="0.8"/>
            <rect x="8" y="2.5" width="2.8" height="8.5" rx="0.8"/><rect x="12" y="0" width="2.8" height="11" rx="0.8"/>
          </svg>
          <svg width="15" height="11" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
            <path d="M1.5 4.2C5.2 0.8 10.8 0.8 14.5 4.2"/><path d="M4.2 7.1C6.4 5.1 9.6 5.1 11.8 7.1"/><circle cx="8" cy="10.2" r="1.1" fill="currentColor" stroke="none"/>
          </svg>
          <span class="vas-battery">84</span>
        </span>
      </div>`;
  }

  function imgOrBox(src, label) {
    const resolved = resolveImg(src);
    if (resolved) return `<img src="${esc(resolved)}" alt="${esc(label)}">`;
    return `<div class="vas-img-placeholder">${esc(label)}</div>`;
  }

  const APPS = {
    messages: {
      id: "messages",
      name: "Messages",
      subtitle: "iOS Dark Liquid Glass · ref: 문자.png",
      light: false,
      fields: [
        { key: "contact", label: "Contact Name / Number", type: "text" },
        { key: "time1", label: "Timestamp 1", type: "text" },
        { key: "msg1Title", label: "Message 1 Title (optional)", type: "text" },
        { key: "msg1Body", label: "Message 1 Body", type: "textarea", full: true },
        { key: "msg1Link", label: "Message 1 Link (optional)", type: "text", full: true },
        { key: "time2", label: "Timestamp 2", type: "text" },
        { key: "msg2Body", label: "Message 2 Body (Highlighted Save)", type: "textarea", full: true },
        { key: "replyBody", label: "My Reply (Blue Bubble)", type: "text", full: true },
        { key: "photo", label: "Attached Photo URL (optional)", type: "text", full: true }
      ],
      preset: {
        statusTime: "3:09",
        contact: "Jordan",
        time1: "Yesterday 4:06 PM",
        msg1Title: "Pizza spot near Bondi",
        msg1Body: "If you are walking along Campbell Parade later, stop by Da Mario or Bella Brutta.",
        msg1Link: "https://maps.google.com/?q=Bella+Brutta+Sydney",
        time2: "Today 11:59 AM",
        msg2Body: "Get the Margherita or clam pizza — stop by when you're nearby before 6 PM so there's no line.",
        replyBody: "Saved it! Going right after the coastal walk.",
        photo: ""
      },
      render(d) {
        const initial = (d.contact || "J").trim().slice(0, 1).toUpperCase();
        return `
          <div class="vas-msg">
            <div class="vas-msg-header">
              <div class="vas-msg-back" aria-hidden="true">
                <svg width="10" height="17" viewBox="0 0 10 17" fill="none"><path d="M8.5 1.5L1.8 8.5L8.5 15.5" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>
              <div class="vas-msg-contact">
                <div class="vas-msg-avatar" data-slot="AVATAR">${esc(initial)}</div>
                <div class="vas-msg-pill" data-slot="TXT: contact">${esc(d.contact)} <span style="opacity:.55">›</span></div>
              </div>
            </div>
            <div class="vas-msg-thread">
              ${d.time1 ? `<div class="vas-msg-time" data-slot="TXT: time1">${esc(d.time1)}</div>` : ""}
              <div class="vas-msg-bubble" data-slot="TXT: msg1">
                ${d.msg1Title ? `<span class="vas-msg-bubble-title">${esc(d.msg1Title)}</span>` : ""}
                ${esc(d.msg1Body)}
                ${d.msg1Link ? `<span class="vas-msg-link">${esc(d.msg1Link)}</span>` : ""}
              </div>
              ${d.time2 ? `<div class="vas-msg-time" data-slot="TXT: time2">${esc(d.time2)}</div>` : ""}
              <div class="vas-msg-bubble" data-slot="TXT: msg2">
                ${esc(d.msg2Body)}
                ${d.photo ? `<div class="vas-msg-photo" data-slot="IMG: photo">${imgOrBox(d.photo, "Attached Photo Slot")}</div>` : ""}
              </div>
              ${d.replyBody ? `<div class="vas-msg-bubble vas-msg-bubble--me" data-slot="TXT: reply">${esc(d.replyBody)}</div>` : ""}
            </div>
            <div class="vas-msg-composer">
              <div class="vas-msg-plus">+</div>
              <div class="vas-msg-input">
                <span>Text Message · RCS</span>
                <svg width="14" height="19" viewBox="0 0 14 19" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="1" width="6" height="10" rx="3"/><path d="M1.5 9.5C1.5 12.5 4 14.5 7 14.5C10 14.5 12.5 12.5 12.5 9.5M7 14.5V18" stroke-linecap="round"/></svg>
              </div>
            </div>
          </div>`;
      }
    },

    maps: {
      id: "maps",
      name: "Google Maps",
      subtitle: "Location Detail Sheet · ref: 지도_로케이션.png",
      light: false,
      fields: [
        { key: "kicker", label: "Top Badge (e.g. Saved · Sydney)", type: "text" },
        { key: "placeName", label: "Place Title", type: "text" },
        { key: "rating", label: "Rating", type: "text" },
        { key: "reviews", label: "Review Count", type: "text" },
        { key: "category", label: "Category", type: "text" },
        { key: "statusLabel", label: "Open / Closed", type: "text" },
        { key: "hoursDetail", label: "Hours Detail", type: "text" },
        { key: "cardTitle", label: "Highlight Card Title", type: "text" },
        { key: "cardDesc", label: "Highlight Description", type: "textarea", full: true },
        { key: "domain", label: "Website Domain", type: "text" },
        { key: "photoMain", label: "Main Photo URL", type: "text", full: true },
        { key: "photoSub1", label: "Top-Right Photo URL", type: "text" },
        { key: "photoSub2", label: "Bottom-Right Photo URL", type: "text" }
      ],
      preset: {
        statusTime: "3:10",
        kicker: "Saved · 3 min walk",
        placeName: "Elements Bar and Grill Walsh Bay",
        rating: "4.8",
        reviews: "(4,655)",
        category: "Steak house · Waterfront",
        statusLabel: "Open",
        hoursDetail: "Closes 10 PM",
        cardTitle: "Fine Dining Experience",
        cardDesc: "Skip the Darling Harbour crowds. Premium steak and seafood a short walk away in Pyrmont.",
        domain: "elementsbarandgrill.com.au",
        photoMain: "",
        photoSub1: "",
        photoSub2: ""
      },
      render(d) {
        const isOpen = /^open/i.test(d.statusLabel || "");
        return `
          <div class="vas-maps">
            <div class="vas-maps-bg">
              <svg class="vas-maps-roads" viewBox="0 0 390 120" fill="none">
                <path d="M-10 30L140 65L260 22L400 72" stroke="#3c5678" stroke-width="5"/>
                <path d="M60 -5L110 120M220 -10L195 125M320 -5L345 120" stroke="#2c415e" stroke-width="3"/>
                <circle cx="215" cy="48" r="10" fill="#ea4335"/><circle cx="215" cy="48" r="4" fill="#fff"/>
              </svg>
            </div>
            <div class="vas-maps-sheet">
              <div class="vas-maps-handle"></div>
              <div class="vas-maps-head">
                <div>
                  ${d.kicker ? `<div class="vas-maps-kicker" data-slot="TXT: kicker">${esc(d.kicker)}</div>` : ""}
                  <h2 class="vas-maps-title" data-slot="TXT: placeName">${esc(d.placeName)}</h2>
                </div>
                <div class="vas-maps-icons" aria-hidden="true">
                  <span class="vas-maps-icon-btn">🔖</span>
                  <span class="vas-maps-icon-btn">↗</span>
                  <span class="vas-maps-icon-btn">✕</span>
                </div>
              </div>
              <div class="vas-maps-meta">
                <div class="vas-maps-rating" data-slot="TXT: rating">
                  <span>${esc(d.rating)}</span>
                  <span class="vas-maps-stars">★★★★★</span>
                  <span>${esc(d.reviews)}</span>
                </div>
                <div data-slot="TXT: category">${esc(d.category)}</div>
                <div class="vas-maps-status" data-slot="TXT: hours">
                  <strong class="${isOpen ? "is-open" : ""}">${esc(d.statusLabel)}</strong> · ${esc(d.hoursDetail)}
                </div>
              </div>
              <div class="vas-maps-card" data-slot="CARD: highlight">
                <div class="vas-maps-card-title">${esc(d.cardTitle)}</div>
                <div class="vas-maps-card-desc">${esc(d.cardDesc)}</div>
                <div class="vas-maps-card-foot">
                  <span class="vas-maps-domain">${esc(d.domain)}</span>
                  <span class="vas-maps-visit">Visit Site</span>
                </div>
              </div>
              <div class="vas-maps-actions">
                <span class="vas-maps-cta vas-maps-cta--primary">↱ Directions</span>
                <span class="vas-maps-cta">📅 Reserve</span>
                <span class="vas-maps-cta">📞 Call</span>
                <span class="vas-maps-cta">🔖 Save</span>
              </div>
              <div class="vas-maps-photos">
                <div class="vas-maps-photo vas-maps-photo--main" data-slot="IMG: photoMain">
                  ${imgOrBox(d.photoMain, "Main Location Photo")}
                  <span class="vas-maps-play">▶</span>
                </div>
                <div class="vas-maps-photo" data-slot="IMG: photoSub1">
                  ${imgOrBox(d.photoSub1, "Photo Slot 2")}
                </div>
                <div class="vas-maps-photo" data-slot="IMG: photoSub2">
                  ${imgOrBox(d.photoSub2, "Photo Slot 3")}
                  <span class="vas-maps-age">5 days ago</span>
                </div>
              </div>
              <div class="vas-maps-tabs">
                <span class="is-active">Overview</span><span>Menu</span><span>Reviews</span><span>Photos</span><span>Updates</span>
              </div>
              <div class="vas-maps-know">
                <span>✨ Know before you go <span class="vas-maps-new">New!</span></span>
                <span style="opacity:.6;font-size:12px">+3</span>
              </div>
            </div>
          </div>`;
      }
    },

    reels: {
      id: "reels",
      name: "Instagram Reels",
      subtitle: "Full-Bleed Video / Post · ref: 릴스.png",
      light: false,
      fields: [
        { key: "handle", label: "Account Handle", type: "text" },
        { key: "likes", label: "Likes", type: "text" },
        { key: "comments", label: "Comments", type: "text" },
        { key: "shares", label: "Shares", type: "text" },
        { key: "saves", label: "Bookmarks", type: "text" },
        { key: "caption", label: "Caption", type: "textarea", full: true },
        { key: "media", label: "Full-Bleed Image / Frame URL", type: "text", full: true }
      ],
      preset: {
        statusTime: "3:15",
        handle: "sydneycoastalwalks",
        likes: "14.5K",
        comments: "46",
        shares: "167",
        saves: "154",
        caption: "Golden hour at Bondi Icebergs pool — arrive before 7 AM for calm ocean lanes... more",
        media: ""
      },
      render(d) {
        const init = (d.handle || "S").replace(/^@/, "").slice(0, 2).toUpperCase();
        return `
          <div class="vas-reels">
            <div class="vas-reels-stage">
              <div class="vas-reels-media" data-slot="IMG: media">
                ${imgOrBox(d.media, "Full-Bleed Reels Frame (9:16)")}
              </div>
              <div class="vas-reels-scrim-top"></div>
              <div class="vas-reels-scrim-bot"></div>
              <div class="vas-reels-top">
                <svg width="11" height="19" viewBox="0 0 11 19" fill="none"><path d="M9.5 1.5L2 9.5L9.5 17.5" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span class="vas-reels-nav-title">Reels</span>
                <span class="vas-reels-nav-muted">Friends</span>
                <span class="vas-reels-friends" aria-hidden="true"><i></i><i></i><i></i></span>
              </div>
              <div class="vas-reels-rail" data-slot="STATS: engagement">
                <div class="vas-reels-stat">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.9"><path d="M12 20.5S3.5 15.2 3.5 9.2C3.5 6.4 5.7 4.2 8.4 4.2C10 4.2 11.4 5 12 6.2C12.6 5 14 4.2 15.6 4.2C18.3 4.2 20.5 6.4 20.5 9.2C20.5 15.2 12 20.5 12 20.5Z"/></svg>
                  <span>${esc(d.likes)}</span>
                </div>
                <div class="vas-reels-stat">
                  <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.9"><path d="M20 11.5C20 16 16.4 19.5 12 19.5C10.6 19.5 9.3 19.2 8.2 18.6L4 20L5.3 16.1C4.5 14.8 4 13.2 4 11.5C4 7 7.6 3.5 12 3.5C16.4 3.5 20 7 20 11.5Z"/></svg>
                  <span>${esc(d.comments)}</span>
                </div>
                <div class="vas-reels-stat">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.9"><path d="M21 3L10 14M21 3L14.5 21L10 14L3 9.5L21 3Z" stroke-linejoin="round"/></svg>
                  <span>${esc(d.shares)}</span>
                </div>
                <div class="vas-reels-stat">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.9"><path d="M6 4H18V20L12 15.5L6 20V4Z" stroke-linejoin="round"/></svg>
                  <span>${esc(d.saves)}</span>
                </div>
              </div>
              <div class="vas-reels-bottom">
                <div class="vas-reels-author">
                  <div class="vas-reels-avatar"><div class="vas-reels-avatar-inner">${esc(init)}</div></div>
                  <span class="vas-reels-handle" data-slot="TXT: handle">${esc(d.handle)}</span>
                  <span class="vas-reels-follow">Follow</span>
                </div>
                <p class="vas-reels-caption" data-slot="TXT: caption">${esc(d.caption)}</p>
              </div>
            </div>
            <div class="vas-reels-commentbar">
              <div class="vas-reels-comment-pill">Add comment...</div>
            </div>
          </div>`;
      }
    },

    safari: {
      id: "safari",
      name: "Safari Article",
      subtitle: "Light Editorial Web Page · ref: 사파리_게시물.png",
      light: true,
      fields: [
        { key: "siteName", label: "Site Name", type: "text" },
        { key: "domain", label: "Bottom Domain Pill", type: "text" },
        { key: "badgeNum", label: "Section Number", type: "text" },
        { key: "tag", label: "Topic Pill", type: "text" },
        { key: "headline", label: "Main Headline", type: "text", full: true },
        { key: "lead", label: "Lead Paragraph", type: "textarea", full: true },
        { key: "callout", label: "Blue Callout Highlight", type: "text", full: true },
        { key: "heroImage", label: "Optional Article Image URL", type: "text", full: true },
        { key: "subHeading", label: "Section 2 Heading", type: "text", full: true },
        { key: "subBody", label: "Section 2 Paragraph", type: "textarea", full: true },
        { key: "noteTitle", label: "Bottom Card Title", type: "text" },
        { key: "noteExample", label: "Bottom Card Detail", type: "text" }
      ],
      preset: {
        statusTime: "3:14",
        siteName: "Broadsheet Sydney",
        domain: "broadsheet.com.au",
        badgeNum: "3",
        tag: "coastal guide + timing",
        headline: "Bondi to Coogee Coastal Walk",
        lead: "Start early in the morning before midday sun hits the sandstone cliffs. Allow around two hours with coffee stops.",
        callout: "Best window: 7:00 AM – 9:30 AM from Icebergs",
        heroImage: "",
        subHeading: "See the route highlights in context",
        subBody: "Each bay along the six-kilometer trail offers calm swimming pools, lookout steps, and casual cafes right off the path.",
        noteTitle: "Bronte Baths",
        noteExample: "Free ocean rock pool halfway through the trail, ideal for a quick swim."
      },
      render(d) {
        const logoChar = (d.siteName || "S").trim().slice(0, 1).toUpperCase();
        return `
          <div class="vas-safari">
            <div class="vas-safari-header">
              <span class="vas-safari-brand" data-slot="TXT: siteName">
                <span class="vas-safari-logo">${esc(logoChar)}</span>
                ${esc(d.siteName)}
              </span>
              <svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="#111827" stroke-width="1.8" stroke-linecap="round"><path d="M1 1H19M1 7H19M1 13H19"/></svg>
            </div>
            <div class="vas-safari-body">
              <div class="vas-safari-card">
                <div class="vas-safari-badges">
                  <span class="vas-safari-num">${esc(d.badgeNum || "1")}</span>
                  <span class="vas-safari-tag" data-slot="TXT: tag">${esc(d.tag)}</span>
                </div>
                <h1 class="vas-safari-h1" data-slot="TXT: headline">${esc(d.headline)}</h1>
                <p class="vas-safari-lead" data-slot="TXT: lead">${esc(d.lead)}</p>
                ${d.heroImage ? `<div class="vas-safari-hero-img" data-slot="IMG: heroImage">${imgOrBox(d.heroImage, "Article Hero Image")}</div>` : ""}
                <div class="vas-safari-callout" data-slot="TXT: callout">${esc(d.callout)}</div>
              </div>
              <div class="vas-safari-section">
                <h2 class="vas-safari-h2" data-slot="TXT: subHeading">${esc(d.subHeading)}</h2>
                <p class="vas-safari-lead" data-slot="TXT: subBody">${esc(d.subBody)}</p>
              </div>
              <div class="vas-safari-subcard" data-slot="CARD: subcard">
                <strong style="font-size:17px">${esc(d.noteTitle)}</strong>
                <span class="vas-safari-kicker">KEY DETAIL</span>
                <p class="vas-safari-lead">${esc(d.noteExample)}</p>
              </div>
            </div>
            <div class="vas-safari-domain-pill" data-slot="TXT: domain">${esc(d.domain)}</div>
          </div>`;
      }
    }
  };

  function detectAppForSave(save) {
    if (!save) return "messages";
    const src = String(save.sourceApp || "").toLowerCase();
    if (src.includes("map") || save.kind === "place") return "maps";
    if (src.includes("insta") || src.includes("reel") || save.kind === "video" || save.kind === "post") return "reels";
    if (src.includes("safari") || src.includes("chrome") || save.kind === "link" || save.kind === "article") return "safari";
    if (src.includes("message") || src.includes("imessage") || src.includes("discord") || save.kind === "message") return "messages";
    return save.image ? "reels" : "safari";
  }

  function mapSaveToAppScreen(appId, save, db) {
    const app = APPS[appId] || APPS.messages;
    const base = { ...app.preset };
    if (!save) return base;
    const place = db?._placesById?.get(save.targetPlaceIds?.[0] || save.savedAtPlaceId);
    const peerImages = (db?.saves || [])
      .filter((s) => s.id !== save.id && s.image && (s.studioGroup === save.studioGroup || s.savedAtPlaceId === save.savedAtPlaceId))
      .map((s) => s.image);
    const dateStr = save.savedAt ? save.savedAt.replace("T", " ").slice(0, 16) : "Today 11:30";
    const bodyText = save.quote || save.body || save.title || "";

    if (appId === "messages") {
      return {
        ...base,
        contact: save.entities?.sender || save.sourceApp || "Jordan",
        time1: dateStr,
        msg1Title: save.title || "",
        msg1Body: bodyText,
        msg1Link: save.url || "",
        time2: "Saved to Spotial",
        msg2Body: place ? `Location: ${place.name} (${place.area || "Sydney"})` : `From ${save.sourceApp || "Messages"}`,
        replyBody: "Got it — keeping this in my Spotlight!",
        photo: save.image || ""
      };
    }
    if (appId === "maps") {
      return {
        ...base,
        kicker: save.entities?.walkTime ? `Saved · ${save.entities.walkTime} walk` : `Saved · ${place?.area || "Sydney"}`,
        placeName: place?.name || save.title || base.placeName,
        category: save.intents?.[0] ? `${save.intents[0]} · ${place?.area || "Sydney"}` : base.category,
        cardTitle: save.title || base.cardTitle,
        cardDesc: bodyText || base.cardDesc,
        domain: save.url ? save.url.replace(/^https?:\/\//, "").split("/")[0] : base.domain,
        photoMain: save.image || peerImages[0] || "",
        photoSub1: peerImages[0] || save.image || "",
        photoSub2: peerImages[1] || peerImages[0] || ""
      };
    }
    if (appId === "reels") {
      const handle = (save.entities?.author || save.sourceApp || "sydney.finds").toLowerCase().replace(/[^a-z0-9._]/g, "");
      return {
        ...base,
        handle: handle || "sydney.finds",
        caption: `${save.title}${bodyText && bodyText !== save.title ? " — " + bodyText : ""}`,
        media: save.image || peerImages[0] || ""
      };
    }
    if (appId === "safari") {
      const domain = save.url ? save.url.replace(/^https?:\/\//, "").split("/")[0] : `${(save.sourceApp || "safari").toLowerCase().replace(/\s+/g, "")}.com`;
      return {
        ...base,
        siteName: save.sourceApp || "Safari Reader",
        domain,
        tag: (save.intents?.[0] || save.kind || "saved guide").toLowerCase(),
        headline: save.title || base.headline,
        lead: bodyText || base.lead,
        callout: place ? `Spot: ${place.name} · ${place.area || "Sydney"}` : `Saved on ${dateStr}`,
        heroImage: save.image || "",
        subHeading: "Context & saved notes",
        subBody: save.body && save.body !== bodyText ? save.body : base.subBody,
        noteTitle: place?.name || save.sourceApp || "Highlight",
        noteExample: save.quote || bodyText || base.noteExample
      };
    }
    return base;
  }

  function renderPhone(appId, data, options = {}) {
    const app = APPS[appId] || APPS.messages;
    const merged = { ...app.preset, ...(data || {}) };
    const phone = document.createElement("div");
    phone.className = `vas-phone ${app.light ? "vas-phone--light" : ""}`;
    phone.dataset.app = app.id;
    phone.dataset.boxing = String(Boolean(options.boxing));
    phone.innerHTML = `${statusBarHtml(merged.statusTime, app.light)}${app.render(merged)}<div class="vas-home-bar" aria-hidden="true"></div>`;
    return phone;
  }

  window.SpotialAppScreens = {
    APPS,
    detectAppForSave,
    mapSaveToAppScreen,
    renderPhone
  };
})();
