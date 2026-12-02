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

  // Crisp monochrome vector icons (VibeIcon / Lucide style)
  const IC = {
    back: '<svg width="10" height="17" viewBox="0 0 10 17" fill="none"><path d="M8.5 1.5L1.8 8.5L8.5 15.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bookmark: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
    share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    more: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    directions: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>',
    calendar: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    phone: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    sparkle: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
    play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1"/><rect x="13.5" y="4" width="4.5" height="16" rx="1"/></svg>',
    heart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20.5S3.5 15.2 3.5 9.2C3.5 6.4 5.7 4.2 8.4 4.2C10 4.2 11.4 5 12 6.2C12.6 5 14 4.2 15.6 4.2C18.3 4.2 20.5 6.4 20.5 9.2C20.5 15.2 12 20.5 12 20.5Z"/></svg>',
    comment: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20 11.5C20 16 16.4 19.5 12 19.5C10.6 19.5 9.3 19.2 8.2 18.6L4 20L5.3 16.1C4.5 14.8 4 13.2 4 11.5C4 7 7.6 3.5 12 3.5C16.4 3.5 20 7 20 11.5Z"/></svg>',
    send: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 3L10 14M21 3L14.5 21L10 14L3 9.5L21 3Z" stroke-linejoin="round"/></svg>',
    thumbUp: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>',
    check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    checklist: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="5" cy="7" r="2"/><line x1="10" y1="7" x2="20" y2="7"/><circle cx="5" cy="16" r="2"/><line x1="10" y1="16" x2="20" y2="16"/></svg>',
    clip: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
    compose: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    sliders: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2" fill="currentColor"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2" fill="currentColor"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="11" cy="18" r="2" fill="currentColor"/></svg>',
    home: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>',
    grid: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-3.6 4.4-5 8-5s6.4 1.4 8 5" stroke-linecap="round"/></svg>',
    cart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.4 11h11.2l2-8H6.4"/></svg>',
    gift: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/></svg>',
    shuffle: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#1db954" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    prev: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="5" width="2.5" height="14" rx="1"/><polygon points="20 5 8 12 20 19 20 5"/></svg>',
    next: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="17.5" y="5" width="2.5" height="14" rx="1"/><polygon points="4 5 16 12 4 19 4 5"/></svg>',
    timer: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>',
    skip15: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/><text x="12" y="15" text-anchor="middle" fill="currentColor" stroke="none" font-size="7.5" font-weight="700">15</text></svg>'
  };

  function statusBarHtml(time, light) {
    return `<div class="vas-statusbar ${light ? "vas-statusbar--light" : ""}"><span class="vas-status-left">${esc(time || "3:10")}<svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M11 1L1 5.4L5.5 6.8L6.9 11L11 1Z"/></svg></span><span class="vas-status-right"><svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor" aria-hidden="true"><rect x="0" y="7" width="2.8" height="4" rx="0.8"/><rect x="4" y="5" width="2.8" height="6" rx="0.8"/><rect x="8" y="2.5" width="2.8" height="8.5" rx="0.8"/><rect x="12" y="0" width="2.8" height="11" rx="0.8"/></svg><svg width="15" height="11" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M1.5 4.2C5.2 0.8 10.8 0.8 14.5 4.2"/><path d="M4.2 7.1C6.4 5.1 9.6 5.1 11.8 7.1"/><circle cx="8" cy="10.2" r="1.1" fill="currentColor" stroke="none"/></svg><span class="vas-battery">84</span></span></div>`;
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
        contact: "Mia",
        time1: "Yesterday 4:06 PM",
        msg1Title: "Bondi walk advice",
        msg1Body: "Do it early, it gets crowded by 10 AM and the cliff path has almost no shade.",
        msg1Link: "",
        time2: "Today 8:15 AM",
        msg2Body: "Start at Icebergs and grab coffee at Tamarama on the way.",
        replyBody: "Saved it! Heading there now.",
        photo: ""
      },
      render(d) {
        const initial = (d.contact || "M").trim().slice(0, 1).toUpperCase();
        const b1 = `${d.msg1Title ? `<span class="vas-msg-bubble-title">${esc(d.msg1Title)}</span>` : ""}${esc(d.msg1Body)}${d.msg1Link ? `<span class="vas-msg-link">${esc(d.msg1Link)}</span>` : ""}`;
        const b2 = `${esc(d.msg2Body)}${d.photo ? `<div class="vas-msg-photo" data-slot="IMG: photo">${imgOrBox(d.photo, "Attached Photo Slot")}</div>` : ""}`;
        return `<div class="vas-msg"><div class="vas-msg-header"><div class="vas-msg-back" aria-hidden="true">${IC.back}</div><div class="vas-msg-contact"><div class="vas-msg-avatar" data-slot="AVATAR">${esc(initial)}</div><div class="vas-msg-pill" data-slot="TXT: contact">${esc(d.contact)} <span style="opacity:.55">›</span></div></div></div><div class="vas-msg-thread">${d.time1 ? `<div class="vas-msg-time" data-slot="TXT: time1">${esc(d.time1)}</div>` : ""}<div class="vas-msg-bubble" data-slot="TXT: msg1">${b1}</div>${d.time2 ? `<div class="vas-msg-time" data-slot="TXT: time2">${esc(d.time2)}</div>` : ""}<div class="vas-msg-bubble" data-slot="TXT: msg2">${b2}</div>${d.replyBody ? `<div class="vas-msg-bubble vas-msg-bubble--me" data-slot="TXT: reply">${esc(d.replyBody)}</div>` : ""}</div><div class="vas-msg-composer"><div class="vas-msg-plus">+</div><div class="vas-msg-input"><span>Text Message · RCS</span><svg width="14" height="19" viewBox="0 0 14 19" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="1" width="6" height="10" rx="3"/><path d="M1.5 9.5C1.5 12.5 4 14.5 7 14.5C10 14.5 12.5 12.5 12.5 9.5M7 14.5V18" stroke-linecap="round"/></svg></div></div></div>`;
      }
    },

    maps: {
      id: "maps",
      name: "Google Maps",
      subtitle: "Location Detail Sheet · ref: 지도_로케이션.png",
      light: false,
      fields: [
        { key: "kicker", label: "Top Badge", type: "text" },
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
        placeName: "Bondi Beach",
        rating: "4.8",
        reviews: "(28,410)",
        category: "Beach · Coastal trailhead",
        statusLabel: "Open",
        hoursDetail: "Open 24 hours",
        cardTitle: "Bondi to Coogee Trailhead",
        cardDesc: "Iconic crescent beach and ocean pool with direct access to the 6 km sandstone cliff coastal walk.",
        domain: "sydney.com/bondi",
        photoMain: "",
        photoSub1: "",
        photoSub2: ""
      },
      render(d) {
        const isOpen = /^open/i.test(d.statusLabel || "");
        return `<div class="vas-maps"><div class="vas-maps-bg"><svg class="vas-maps-roads" viewBox="0 0 390 120" fill="none"><path d="M-10 30L140 65L260 22L400 72" stroke="#3c5678" stroke-width="5"/><path d="M60 -5L110 120M220 -10L195 125M320 -5L345 120" stroke="#2c415e" stroke-width="3"/><circle cx="215" cy="48" r="10" fill="#ea4335"/><circle cx="215" cy="48" r="4" fill="#fff"/></svg></div><div class="vas-maps-sheet"><div class="vas-maps-handle"></div><div class="vas-maps-head"><div>${d.kicker ? `<div class="vas-maps-kicker" data-slot="TXT: kicker">${esc(d.kicker)}</div>` : ""}<h2 class="vas-maps-title" data-slot="TXT: placeName">${esc(d.placeName)}</h2></div><div class="vas-maps-icons" aria-hidden="true"><span class="vas-maps-icon-btn">${IC.bookmark}</span><span class="vas-maps-icon-btn">${IC.share}</span><span class="vas-maps-icon-btn">${IC.close}</span></div></div><div class="vas-maps-meta"><div class="vas-maps-rating" data-slot="TXT: rating"><span>${esc(d.rating)}</span><span class="vas-maps-stars">★★★★★</span><span>${esc(d.reviews)}</span></div><div data-slot="TXT: category">${esc(d.category)}</div><div class="vas-maps-status" data-slot="TXT: hours"><strong class="${isOpen ? "is-open" : ""}">${esc(d.statusLabel)}</strong> · ${esc(d.hoursDetail)}</div></div><div class="vas-maps-card" data-slot="CARD: highlight"><div class="vas-maps-card-title">${esc(d.cardTitle)}</div><div class="vas-maps-card-desc">${esc(d.cardDesc)}</div><div class="vas-maps-card-foot"><span class="vas-maps-domain">${esc(d.domain)}</span><span class="vas-maps-visit">Visit Site</span></div></div><div class="vas-maps-actions"><span class="vas-maps-cta vas-maps-cta--primary">${IC.directions} Directions</span><span class="vas-maps-cta">${IC.calendar} Reserve</span><span class="vas-maps-cta">${IC.phone} Call</span><span class="vas-maps-cta">${IC.bookmark} Save</span></div><div class="vas-maps-photos"><div class="vas-maps-photo vas-maps-photo--main" data-slot="IMG: photoMain">${imgOrBox(d.photoMain, "Main Location Photo")}<span class="vas-maps-play">${IC.play}</span></div><div class="vas-maps-photo" data-slot="IMG: photoSub1">${imgOrBox(d.photoSub1, "Photo Slot 2")}</div><div class="vas-maps-photo" data-slot="IMG: photoSub2">${imgOrBox(d.photoSub2, "Photo Slot 3")}<span class="vas-maps-age">5 days ago</span></div></div><div class="vas-maps-tabs"><span class="is-active">Overview</span><span>Menu</span><span>Reviews</span><span>Photos</span><span>Updates</span></div><div class="vas-maps-know"><span style="display:inline-flex;align-items:center;gap:6px">${IC.sparkle} Know before you go <span class="vas-maps-new">New!</span></span><span style="opacity:.6;font-size:12px">+3</span></div></div></div>`;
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
        caption: "The ocean pool at Bondi — arrive before 7 AM for calm lanes and golden cliff light... more",
        media: ""
      },
      render(d) {
        const init = (d.handle || "S").replace(/^@/, "").slice(0, 2).toUpperCase();
        return `<div class="vas-reels"><div class="vas-reels-stage"><div class="vas-reels-media" data-slot="IMG: media">${imgOrBox(d.media, "Full-Bleed Reels Frame (9:16)")}</div><div class="vas-reels-scrim-top"></div><div class="vas-reels-scrim-bot"></div><div class="vas-reels-top">${IC.back}<span class="vas-reels-nav-title">Reels</span><span class="vas-reels-nav-muted">Friends</span><span class="vas-reels-friends" aria-hidden="true"><i></i><i></i><i></i></span></div><div class="vas-reels-rail" data-slot="STATS: engagement"><div class="vas-reels-stat">${IC.heart}<span>${esc(d.likes)}</span></div><div class="vas-reels-stat">${IC.comment}<span>${esc(d.comments)}</span></div><div class="vas-reels-stat">${IC.send}<span>${esc(d.shares)}</span></div><div class="vas-reels-stat">${IC.bookmark}<span>${esc(d.saves)}</span></div></div><div class="vas-reels-bottom"><div class="vas-reels-author"><div class="vas-reels-avatar"><div class="vas-reels-avatar-inner">${esc(init)}</div></div><span class="vas-reels-handle" data-slot="TXT: handle">${esc(d.handle)}</span><span class="vas-reels-follow">Follow</span></div><p class="vas-reels-caption" data-slot="TXT: caption">${esc(d.caption)}</p></div></div><div class="vas-reels-commentbar"><div class="vas-reels-comment-pill">Add comment...</div></div></div>`;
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
        return `<div class="vas-safari"><div class="vas-safari-header"><span class="vas-safari-brand" data-slot="TXT: siteName"><span class="vas-safari-logo">${esc(logoChar)}</span>${esc(d.siteName)}</span><svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="#111827" stroke-width="1.8" stroke-linecap="round"><path d="M1 1H19M1 7H19M1 13H19"/></svg></div><div class="vas-safari-body"><div class="vas-safari-card"><div class="vas-safari-badges"><span class="vas-safari-num">${esc(d.badgeNum || "1")}</span><span class="vas-safari-tag" data-slot="TXT: tag">${esc(d.tag)}</span></div><h1 class="vas-safari-h1" data-slot="TXT: headline">${esc(d.headline)}</h1><p class="vas-safari-lead" data-slot="TXT: lead">${esc(d.lead)}</p>${d.heroImage ? `<div class="vas-safari-hero-img" data-slot="IMG: heroImage">${imgOrBox(d.heroImage, "Article Hero Image")}</div>` : ""}<div class="vas-safari-callout" data-slot="TXT: callout">${esc(d.callout)}</div></div><div class="vas-safari-section"><h2 class="vas-safari-h2" data-slot="TXT: subHeading">${esc(d.subHeading)}</h2><p class="vas-safari-lead" data-slot="TXT: subBody">${esc(d.subBody)}</p></div><div class="vas-safari-subcard" data-slot="CARD: subcard"><strong style="font-size:17px">${esc(d.noteTitle)}</strong><span class="vas-safari-kicker">KEY DETAIL</span><p class="vas-safari-lead">${esc(d.noteExample)}</p></div></div><div class="vas-safari-domain-pill" data-slot="TXT: domain">${esc(d.domain)}</div></div>`;
      }
    },

    notes: {
      id: "notes",
      name: "Apple Notes",
      subtitle: "Dark Memo Canvas · ref: 메모.png",
      light: false,
      fields: [
        { key: "date", label: "Note Timestamp", type: "text" },
        { key: "title", label: "Note Title", type: "text" },
        { key: "para1", label: "Paragraph 1", type: "textarea", full: true },
        { key: "para2", label: "Paragraph 2", type: "textarea", full: true },
        { key: "para3", label: "Paragraph 3", type: "textarea", full: true }
      ],
      preset: {
        statusTime: "3:16",
        date: "November 30, 2026 at 3:59 PM",
        title: "Sun tip for Bondi walk",
        para1: "Pack SPF 50+ sunscreen, sunglasses, and a reusable water bottle before leaving the hotel.",
        para2: "Zero shade between Bondi Icebergs and Tamarama after 10 AM.\nRefill station is right by Bronte Park.",
        para3: "Post-swim checklist:\nQuick-dry towel & spare tee in tote bag."
      },
      render(d) {
        return `<div class="vas-notes"><div class="vas-notes-top"><span class="vas-glass-btn">${IC.back}</span><span class="vas-glass-pill">${IC.share}${IC.more}</span></div><div class="vas-notes-date" data-slot="TXT: date">${esc(d.date)}</div><div class="vas-notes-body"><h2 class="vas-notes-title" data-slot="TXT: title">${esc(d.title)}</h2><p class="vas-notes-para" data-slot="TXT: para1">${esc(d.para1)}</p>${d.para2 ? `<p class="vas-notes-para" data-slot="TXT: para2">${esc(d.para2)}</p>` : ""}${d.para3 ? `<p class="vas-notes-para" data-slot="TXT: para3">${esc(d.para3)}</p>` : ""}</div><div class="vas-notes-toolbar"><span class="vas-glass-pill">${IC.checklist}${IC.clip}${IC.sparkle}</span><span class="vas-glass-btn">${IC.compose}</span></div></div>`;
      }
    },

    notion: {
      id: "notion",
      name: "Notion Tasks",
      subtitle: "Dark Task Database · ref: 노션_할일.png",
      light: false,
      fields: [
        { key: "pageTitle", label: "Header Title", type: "text" },
        { key: "sectionTitle", label: "Board Heading", type: "text" },
        { key: "tasks", label: "Tasks (1 per line)", type: "textarea", full: true }
      ],
      preset: {
        statusTime: "3:18",
        pageTitle: "Trip Tasks",
        sectionTitle: "Due Today",
        tasks: "Confirm Bondi morning route\nPack sunscreen & swim gear\nCheck Bronte cafe hours\nBook dinner table near Circular Quay\nDownload offline Sydney transit map"
      },
      render(d) {
        const rows = String(d.tasks || "").split("\n").map(s => s.trim()).filter(Boolean);
        return `<div class="vas-notion"><div class="vas-notion-top"><div class="vas-notion-crumb">${IC.back}<div><strong style="font-size:15px" data-slot="TXT: pageTitle">${esc(d.pageTitle)}</strong><div style="font-size:11px;opacity:.55">Private page</div></div></div><div style="display:flex;gap:14px;align-items:center">${IC.share}${IC.more}</div></div><div class="vas-notion-body"><h1 class="vas-notion-h1" data-slot="TXT: sectionTitle">${esc(d.sectionTitle)}</h1><div class="vas-notion-bar"><span class="vas-notion-view">${IC.checklist} Table ▾</span><div style="display:flex;align-items:center;gap:12px;color:#999">${IC.search}${IC.sliders}<span class="vas-notion-new">+ ▾</span></div></div><div class="vas-notion-list" data-slot="LIST: tasks">${rows.map(t => `<div class="vas-notion-row"><div class="vas-notion-row-head"><span style="opacity:.45;font-size:10px">▶</span><span>${esc(t)}</span></div><span class="vas-notion-check"></span></div>`).join("")}</div></div><div class="vas-notion-ai"><span class="vas-glass-btn">${IC.checklist}</span><div class="vas-notion-ai-pill">${IC.sparkle}<span>Ask Notion AI</span></div><span class="vas-glass-btn">${IC.compose}</span></div></div>`;
      }
    },

    reminders: {
      id: "reminders",
      name: "Reminders",
      subtitle: "iOS Dark Checklist · ref: 리마인더_할일.png",
      light: false,
      fields: [
        { key: "sec1Title", label: "Section 1 Title", type: "text" },
        { key: "sec1Items", label: "Section 1 Items (1 per line)", type: "textarea", full: true },
        { key: "dueDate", label: "First Item Due Date", type: "text" },
        { key: "sec2Title", label: "Section 2 Title", type: "text" },
        { key: "sec2Items", label: "Section 2 Items (1 per line)", type: "textarea", full: true }
      ],
      preset: {
        statusTime: "3:17",
        sec1Title: "Packing & Beach Kit",
        sec1Items: "SPF 50+ reef-safe sunscreen\nMicrofiber travel towel\nPortable phone charger",
        dueDate: "Tomorrow, 7:00 AM",
        sec2Title: "Saved Links",
        sec2Items: "https://broadsheet.com.au/sydney/bondi-walk\n!!! Confirm ferry schedule to Manly\nCheck museum late-night opening"
      },
      render(d) {
        const l1 = String(d.sec1Items || "").split("\n").map(s => s.trim()).filter(Boolean);
        const l2 = String(d.sec2Items || "").split("\n").map(s => s.trim()).filter(Boolean);
        return `<div class="vas-rem"><div class="vas-rem-top"><span class="vas-glass-btn">${IC.back}</span><strong style="font-size:16px">All</strong><span class="vas-glass-btn">${IC.more}</span></div><div class="vas-rem-body"><div><div class="vas-rem-sec-title" data-slot="TXT: sec1Title">${esc(d.sec1Title)}</div><div data-slot="LIST: sec1Items">${l1.map((it, i) => `<div class="vas-rem-item"><span class="vas-rem-circle"></span><div><div>${esc(it)}</div>${i === 0 && d.dueDate ? `<div class="vas-rem-due">${esc(d.dueDate)}</div>` : ""}</div></div>`).join("")}</div></div><div><div class="vas-rem-sec-title" data-slot="TXT: sec2Title">${esc(d.sec2Title)}</div><div data-slot="LIST: sec2Items">${l2.map(it => `<div class="vas-rem-item"><span class="vas-rem-circle"></span><div class="${/^https?:/.test(it) ? "vas-rem-link" : ""}">${esc(it)}</div></div>`).join("")}</div></div></div></div>`;
      }
    },

    youtube: {
      id: "youtube",
      name: "YouTube",
      subtitle: "Video Player + Comments · ref: 유튜브.png",
      light: false,
      fields: [
        { key: "media", label: "Video Frame / Thumbnail URL", type: "text", full: true },
        { key: "subtitle", label: "Video Caption Overlay", type: "text", full: true },
        { key: "cmt1User", label: "Comment 1 Handle", type: "text" },
        { key: "cmt1Text", label: "Comment 1 Body", type: "textarea", full: true },
        { key: "cmt2User", label: "Comment 2 Handle", type: "text" },
        { key: "cmt2Text", label: "Comment 2 Body", type: "textarea", full: true }
      ],
      preset: {
        statusTime: "3:16",
        media: "",
        subtitle: "Best post-swim breakfast spots right off Bondi Beach",
        cmt1User: "@sydneyeats · 1d ago",
        cmt1Text: "The ricotta hotcakes and chili scrambled eggs at Porch and Parlour are unbeatable right after an early ocean swim.",
        cmt2User: "@oliviatravels · 2d ago",
        cmt2Text: "Saving this for our Bondi to Coogee morning walk — looks so good!"
      },
      render(d) {
        const av1 = (d.cmt1User || "S").replace(/^@/, "").slice(0, 1).toUpperCase();
        const av2 = (d.cmt2User || "O").replace(/^@/, "").slice(0, 1).toUpperCase();
        return `<div class="vas-yt"><div class="vas-yt-player" data-slot="IMG: media">${imgOrBox(d.media, "YouTube Video Frame (16:9)")}${d.subtitle ? `<div class="vas-yt-caption" data-slot="TXT: subtitle">${esc(d.subtitle)}</div>` : ""}</div><div class="vas-yt-sheet"><div class="vas-yt-head"><strong style="font-size:17px">Comments</strong><div style="display:flex;gap:14px;align-items:center">${IC.close}</div></div><div class="vas-yt-comments"><div class="vas-yt-cmt" data-slot="TXT: cmt1"><span class="vas-yt-av">${esc(av1)}</span><div><div class="vas-yt-meta">${esc(d.cmt1User)}</div><div class="vas-yt-text">${esc(d.cmt1Text)}</div><div class="vas-yt-actions">${IC.thumbUp} 135 &nbsp; ${IC.comment} 4</div></div></div><div class="vas-yt-cmt" data-slot="TXT: cmt2"><span class="vas-yt-av" style="background:#3b7ddd">${esc(av2)}</span><div><div class="vas-yt-meta">${esc(d.cmt2User)}</div><div class="vas-yt-text">${esc(d.cmt2Text)}</div><div class="vas-yt-actions">${IC.thumbUp} 18 &nbsp; ${IC.comment} 1</div></div></div></div></div><div class="vas-yt-inputbar"><div class="vas-yt-input">Add a comment...</div>${IC.heart}</div></div>`;
      }
    },

    voice: {
      id: "voice",
      name: "Voice Memos",
      subtitle: "Light Transcript Sheet · ref: 음성녹음_전사문.png",
      light: true,
      fields: [
        { key: "title", label: "Recording Title", type: "text" },
        { key: "meta", label: "Date & Duration", type: "text" },
        { key: "highlightWord", label: "Highlighted Spoken Phrase", type: "text", full: true },
        { key: "transcript", label: "Transcript Text", type: "textarea", full: true },
        { key: "timer", label: "Playback Timestamp", type: "text" }
      ],
      preset: {
        statusTime: "3:18",
        title: "Bondi Walk Voice Note",
        meta: "Nov 30, 2026 · 1:08",
        highlightWord: "start at Icebergs",
        transcript: "Quick reminder for tomorrow morning — start at Icebergs before nine so we beat the midday sun. Stop at Bronte Baths for a quick dip and grab iced lattes on the way back.",
        timer: "0:00:05.05"
      },
      render(d) {
        const safeText = esc(d.transcript);
        const safeHi = esc(d.highlightWord);
        const formatted = safeHi && safeText.includes(safeHi) ? safeText.replace(safeHi, `<strong>${safeHi}</strong>`) : safeText;
        return `<div class="vas-voice"><div class="vas-voice-sheet"><div class="vas-maps-handle" style="background:#d1d1d6"></div><div class="vas-voice-top"><span class="vas-voice-btn">${IC.more}</span><span class="vas-voice-done">${IC.check}</span></div><h2 class="vas-voice-title" data-slot="TXT: title">${esc(d.title)}</h2><div class="vas-voice-meta" data-slot="TXT: meta">${esc(d.meta)}</div><div class="vas-voice-transcript" data-slot="TXT: transcript">${formatted}</div><div class="vas-voice-timer" data-slot="TXT: timer">${esc(d.timer)}</div><div class="vas-voice-controls">${IC.skip15}${IC.pause}${IC.skip15}</div><div class="vas-voice-foot"><span class="vas-voice-done">${IC.comment}</span><span class="vas-voice-replace">Replace</span><span class="vas-voice-btn">${IC.sliders}</span></div></div></div>`;
      }
    },

    music: {
      id: "music",
      name: "Spotify Music",
      subtitle: "Now Playing View · ref: 음악.png",
      light: false,
      fields: [
        { key: "playlist", label: "Playlist Name", type: "text" },
        { key: "track", label: "Track Title", type: "text" },
        { key: "artist", label: "Artist Name", type: "text", full: true },
        { key: "artwork", label: "Album Artwork URL", type: "text", full: true },
        { key: "elapsed", label: "Elapsed", type: "text" },
        { key: "remaining", label: "Remaining", type: "text" }
      ],
      preset: {
        statusTime: "3:19",
        playlist: "Sydney Coastal Chill",
        track: "Pretty Boy",
        artist: "Bones & The Boy, Gentle Bones, lullaboy",
        artwork: "",
        elapsed: "1:44",
        remaining: "-0:48"
      },
      render(d) {
        return `<div class="vas-music"><div class="vas-music-top"><span style="transform:rotate(-90deg);display:inline-flex">${IC.back}</span><span data-slot="TXT: playlist">${esc(d.playlist)}</span>${IC.more}</div><div class="vas-music-art" data-slot="IMG: artwork">${imgOrBox(d.artwork, "Album Artwork (1:1)")}</div><div class="vas-music-info"><div><div class="vas-music-track" data-slot="TXT: track">${esc(d.track)}</div><div class="vas-music-artist" data-slot="TXT: artist">${esc(d.artist)}</div></div><span style="width:28px;height:28px;border-radius:50%;border:2px solid #fff;display:grid;place-items:center;font-weight:700">+</span></div><div class="vas-music-bar"><i></i></div><div class="vas-music-times"><span>${esc(d.elapsed)}</span><span>${esc(d.remaining)}</span></div><div class="vas-music-controls">${IC.shuffle}${IC.prev}<span class="vas-music-play">${IC.play}</span>${IC.next}${IC.timer}</div><div style="display:flex;justify-content:space-between;opacity:.85">${IC.sliders}<div style="display:flex;gap:18px">${IC.share}${IC.checklist}</div></div><div class="vas-music-lyrics">Lyrics preview</div></div>`;
      }
    },

    shopping: {
      id: "shopping",
      name: "Shopping Product",
      subtitle: "Light E-Commerce Detail · ref: 앱쇼핑_상품.png",
      light: true,
      fields: [
        { key: "brand", label: "Brand Name", type: "text" },
        { key: "socialProof", label: "Social Proof Line", type: "text" },
        { key: "title", label: "Product Title", type: "text", full: true },
        { key: "price", label: "Price", type: "text" },
        { key: "reviews", label: "Review Count", type: "text" },
        { key: "tags", label: "Feature Tags", type: "text", full: true },
        { key: "photo", label: "Product Photo URL", type: "text", full: true }
      ],
      preset: {
        statusTime: "3:19",
        brand: "Sunscreen Co.",
        socialProof: "200+ bought in past month",
        title: "Reef-Safe SPF 50+ Mineral Beach Kit — Water Resistant 80 Min",
        price: "$34.00",
        reviews: "257",
        tags: "Lightweight finish | Ocean safe | Travel size 100ml",
        photo: ""
      },
      render(d) {
        return `<div class="vas-shop"><div class="vas-shop-top">${IC.back}</div><div class="vas-shop-body"><div class="vas-shop-hero" data-slot="IMG: photo">${imgOrBox(d.photo, "Product Hero Photo")}<span class="vas-shop-heart">${IC.heart}</span><span class="vas-shop-detail-pill">Details ›</span></div><div class="vas-shop-info"><div class="vas-shop-social"><span data-slot="TXT: socialProof">${esc(d.socialProof)}</span><span style="display:inline-flex;gap:14px">${IC.gift}${IC.share}</span></div><div class="vas-shop-brandrow"><strong data-slot="TXT: brand">${esc(d.brand)} ›</strong><span style="color:#f59e0b;font-size:13px">★★★★★ <span style="color:#333;text-decoration:underline">${esc(d.reviews)}</span></span></div><div class="vas-shop-title" data-slot="TXT: title">${esc(d.title)}</div><div class="vas-shop-price" data-slot="TXT: price">${esc(d.price)}</div><div class="vas-shop-tags" data-slot="TXT: tags">${esc(d.tags)}</div></div></div><div class="vas-shop-buybar"><span class="vas-shop-qty">1 ▾</span><span class="vas-shop-cartbtn">Add to Cart</span><span class="vas-shop-buybtn">Buy Now</span></div><div class="vas-shop-tabbar">${IC.home}${IC.grid}${IC.search}${IC.user}${IC.cart}</div></div>`;
      }
    }
  };

  function detectAppForSave(save) {
    if (!save) return "messages";
    const src = String(save.sourceApp || "").toLowerCase();
    if (src.includes("map") || save.kind === "place") return "maps";
    if (src.includes("youtube")) return "youtube";
    if (src.includes("insta") || src.includes("reel") || save.kind === "video" || save.kind === "post") return "reels";
    if (src.includes("note") || save.kind === "memo") return "notes";
    if (src.includes("notion")) return "notion";
    if (src.includes("remind") || src.includes("calendar")) return "reminders";
    if (src.includes("voice") || save.kind === "voice") return "voice";
    if (src.includes("spotify") || src.includes("music")) return "music";
    if (src.includes("shop") || src.includes("amazon") || save.kind === "product") return "shopping";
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
        contact: save.entities?.sender || (save.title.includes("'s") ? save.title.split("'s")[0] : save.sourceApp || "Jordan"),
        time1: dateStr,
        msg1Title: save.title || "",
        msg1Body: bodyText,
        msg1Link: save.url || "",
        time2: "Saved to Spotial",
        msg2Body: place ? `Spot: ${place.name} (${place.area || "Sydney"})` : `Captured from ${save.sourceApp || "Messages"}`,
        replyBody: "Saved it — keeping this in my Spotlight!",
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
    if (appId === "youtube") {
      return {
        ...base,
        media: save.image || peerImages[0] || "",
        subtitle: save.title || base.subtitle,
        cmt1Text: bodyText || base.cmt1Text,
        cmt2Text: place ? `Pinned for ${place.name} (${place.area || "Sydney"})` : base.cmt2Text
      };
    }
    if (appId === "notes") {
      const lines = bodyText.split(/\.\s+|\n/).filter(Boolean);
      return {
        ...base,
        date: dateStr,
        title: save.title || base.title,
        para1: lines[0] || bodyText,
        para2: lines.slice(1).join("\n") || (place ? `Location: ${place.name}` : ""),
        para3: save.intents?.length ? `Tags: ${save.intents.join(" · ")}` : ""
      };
    }
    if (appId === "notion") {
      return { ...base, pageTitle: save.sourceApp || "Tasks", sectionTitle: save.title || base.sectionTitle, tasks: bodyText.replace(/,\s*/g, "\n") || base.tasks };
    }
    if (appId === "reminders") {
      return { ...base, sec1Title: save.title || base.sec1Title, sec1Items: bodyText.replace(/,\s*/g, "\n") || base.sec1Items, dueDate: dateStr };
    }
    if (appId === "voice") {
      return { ...base, title: save.title || base.title, meta: dateStr, highlightWord: save.title.split(" ").slice(0, 3).join(" "), transcript: bodyText || base.transcript };
    }
    if (appId === "music") {
      return { ...base, track: save.title || base.track, artist: save.entities?.author || save.sourceApp || base.artist, artwork: save.image || "" };
    }
    if (appId === "shopping") {
      return { ...base, brand: save.sourceApp || base.brand, title: save.title || base.title, tags: bodyText || base.tags, photo: save.image || "" };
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
