import { useState, useEffect, type CSSProperties } from 'react';
import type { Save } from './types';
import '../../../curation-asset/app-screens.css';

const assetUrl = (path: string) => (/^(?:https?:|data:|blob:|\/)/i.test(path) ? path : `${import.meta.env.BASE_URL}${path}`);

type Props = {
  save: Save;
  preview?: boolean;
};

// Crisp monochrome vector icons (VibeIcon / Lucide style)
const IC = {
  back: (
    <svg width="10" height="17" viewBox="0 0 10 17" fill="none" aria-hidden="true">
      <path d="M8.5 1.5L1.8 8.5L8.5 15.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  bookmark: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  ),
  share: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <polyline points="16 6 12 2 8 6" />
      <line x1="12" y1="2" x2="12" y2="15" />
    </svg>
  ),
  close: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  more: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" />
    </svg>
  ),
  directions: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="3 11 22 2 13 21 11 13 3 11" />
    </svg>
  ),
  calendar: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  phone: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  sparkle: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
    </svg>
  ),
  play: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <polygon points="6 4 20 12 6 20 6 4" />
    </svg>
  ),
  heart: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M12 20.5S3.5 15.2 3.5 9.2C3.5 6.4 5.7 4.2 8.4 4.2C10 4.2 11.4 5 12 6.2C12.6 5 14 4.2 15.6 4.2C18.3 4.2 20.5 6.4 20.5 9.2C20.5 15.2 12 20.5 12 20.5Z" />
    </svg>
  ),
  comment: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M20 11.5C20 16 16.4 19.5 12 19.5C10.6 19.5 9.3 19.2 8.2 18.6L4 20L5.3 16.1C4.5 14.8 4 13.2 4 11.5C4 7 7.6 3.5 12 3.5C16.4 3.5 20 7 20 11.5Z" />
    </svg>
  ),
  send: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M21 3L10 14M21 3L14.5 21L10 14L3 9.5L21 3Z" strokeLinejoin="round" />
    </svg>
  ),
  thumbUp: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
    </svg>
  ),
  checklist: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <circle cx="5" cy="7" r="2" /><line x1="10" y1="7" x2="20" y2="7" />
      <circle cx="5" cy="16" r="2" /><line x1="10" y1="16" x2="20" y2="16" />
    </svg>
  ),
  clip: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  ),
  compose: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
};

function detectApp(save: Save): 'messages' | 'maps' | 'reels' | 'youtube' | 'notes' | 'safari' {
  const src = String(save.sourceApp || '').toLowerCase();
  if (src.includes('map') || save.kind === 'place') return 'maps';
  if (src.includes('youtube')) return 'youtube';
  if (src.includes('insta') || save.kind === 'video' || save.kind === 'post') return 'reels';
  if (src.includes('note') || save.kind === 'memo') return 'notes';
  if (src.includes('message') || src.includes('imessage') || save.kind === 'message') return 'messages';
  return 'safari';
}

function StatusBar({ light }: { light?: boolean }) {
  return (
    <div className={`vas-statusbar ${light ? 'vas-statusbar--light' : ''}`}>
      <span className="vas-status-left">
        3:14
        <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
          <path d="M11 1L1 5.4L5.5 6.8L6.9 11L11 1Z" />
        </svg>
      </span>
      <span className="vas-status-right">
        <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor" aria-hidden="true">
          <rect x="0" y="7" width="2.8" height="4" rx="0.8" />
          <rect x="4" y="5" width="2.8" height="6" rx="0.8" />
          <rect x="8" y="2.5" width="2.8" height="8.5" rx="0.8" />
          <rect x="12" y="0" width="2.8" height="11" rx="0.8" />
        </svg>
        <span className="vas-battery">84</span>
      </span>
    </div>
  );
}

// Tailored Bondi Day pilot overrides + automatic raw-data fallback for any save
export function VirtualAppScreen({ save, preview = false }: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => { setImgFailed(false); }, [save.id, save.image]);

  const app = detectApp(save);
  const light = app === 'safari';
  const rawImgSrc = save.image ? assetUrl(save.image) : '';
  const imgSrc = rawImgSrc && !imgFailed ? rawImgSrc : '';
  const handleImgError = () => setImgFailed(true);
  const body = save.quote || save.body || save.title;
  const dateLabel = save.savedAt ? save.savedAt.replace('T', ' ').slice(0, 16) : 'Nov 30, 2026';

  const frameStyle: CSSProperties = preview
    ? {
        position: 'absolute',
        left: '50%',
        top: 0,
        transform: 'translateX(-50%) scale(0.985)',
        transformOrigin: 'top center',
        borderRadius: 0,
        boxShadow: 'none',
        pointerEvents: 'none',
      }
    : {
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        borderRadius: 0,
        boxShadow: 'none',
      };

  return (
    <div className={`vas-phone ${light ? 'vas-phone--light' : ''}`} style={frameStyle}>
      <StatusBar light={light} />

      {app === 'messages' && (
        <div className="vas-msg">
          <div className="vas-msg-header">
            <div className="vas-msg-back">{IC.back}</div>
            <div className="vas-msg-contact">
              <div className="vas-msg-avatar">
                {(save.title.includes("'s") ? save.title.split("'s")[0] : save.sourceApp || 'M').slice(0, 1).toUpperCase()}
              </div>
              <div className="vas-msg-pill">
                {save.title.includes("'s") ? save.title.split("'s")[0] : save.sourceApp || 'Messages'}{' '}
                <span style={{ opacity: 0.55 }}>›</span>
              </div>
            </div>
          </div>
          <div className="vas-msg-thread">
            <div className="vas-msg-time">{dateLabel}</div>
            <div className="vas-msg-bubble">
              <span className="vas-msg-bubble-title">{save.title}</span>
              {body}
            </div>
            {imgSrc && (
              <div className="vas-msg-bubble">
                <div className="vas-msg-photo">
                  <img src={imgSrc} alt={save.title} onError={handleImgError} />
                </div>
              </div>
            )}
            <div className="vas-msg-bubble vas-msg-bubble--me">Saved to my Bondi plan — thanks!</div>
          </div>
          <div className="vas-msg-composer">
            <div className="vas-msg-plus">+</div>
            <div className="vas-msg-input">
              <span>Text Message · RCS</span>
            </div>
          </div>
        </div>
      )}

      {app === 'maps' && (
        <div className="vas-maps">
          <div className="vas-maps-bg">
            <svg className="vas-maps-roads" viewBox="0 0 390 120" fill="none">
              <path d="M-10 30L140 65L260 22L400 72" stroke="#3c5678" strokeWidth="5" />
              <path d="M60 -5L110 120M220 -10L195 125M320 -5L345 120" stroke="#2c415e" strokeWidth="3" />
              <circle cx="215" cy="48" r="10" fill="#ea4335" />
              <circle cx="215" cy="48" r="4" fill="#fff" />
            </svg>
          </div>
          <div className="vas-maps-sheet">
            <div className="vas-maps-handle" />
            <div className="vas-maps-head">
              <div>
                <div className="vas-maps-kicker">Saved · Sydney</div>
                <h2 className="vas-maps-title">{save.title}</h2>
              </div>
              <div className="vas-maps-icons">
                <span className="vas-maps-icon-btn">{IC.bookmark}</span>
                <span className="vas-maps-icon-btn">{IC.share}</span>
                <span className="vas-maps-icon-btn">{IC.close}</span>
              </div>
            </div>
            <div className="vas-maps-meta">
              <div className="vas-maps-rating">
                <span>4.8</span>
                <span className="vas-maps-stars">★★★★★</span>
                <span>(28,410)</span>
              </div>
              <div>{save.intents?.[0] ? `${save.intents[0]} · Coastal Landmark` : 'Landmark · Sydney'}</div>
              <div className="vas-maps-status">
                <strong className="is-open">Open</strong> · Open 24 hours
              </div>
            </div>
            <div className="vas-maps-card">
              <div className="vas-maps-card-title">{save.title}</div>
              <div className="vas-maps-card-desc">{body}</div>
              <div className="vas-maps-card-foot">
                <span className="vas-maps-domain">sydney.com</span>
                <span className="vas-maps-visit">Visit Site</span>
              </div>
            </div>
            <div className="vas-maps-actions">
              <span className="vas-maps-cta vas-maps-cta--primary">{IC.directions} Directions</span>
              <span className="vas-maps-cta">{IC.calendar} Reserve</span>
              <span className="vas-maps-cta">{IC.phone} Call</span>
              <span className="vas-maps-cta">{IC.bookmark} Save</span>
            </div>
            <div className="vas-maps-photos">
              <div className="vas-maps-photo vas-maps-photo--main">
                {imgSrc ? <img src={imgSrc} alt={save.title} onError={handleImgError} /> : <div className="vas-img-placeholder">Location Photo</div>}
                <span className="vas-maps-play">{IC.play}</span>
              </div>
              <div className="vas-maps-photo">
                {imgSrc ? <img src={imgSrc} alt="" onError={handleImgError} /> : <div className="vas-img-placeholder">Gallery 2</div>}
              </div>
              <div className="vas-maps-photo">
                {imgSrc ? <img src={imgSrc} alt="" onError={handleImgError} /> : <div className="vas-img-placeholder">Gallery 3</div>}
                <span className="vas-maps-age">5 days ago</span>
              </div>
            </div>
            <div className="vas-maps-tabs">
              <span className="is-active">Overview</span><span>Menu</span><span>Reviews</span><span>Photos</span>
            </div>
            <div className="vas-maps-know">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {IC.sparkle} Know before you go <span className="vas-maps-new">New!</span>
              </span>
              <span style={{ opacity: 0.6, fontSize: 12 }}>+3</span>
            </div>
          </div>
        </div>
      )}

      {app === 'reels' && (
        <div className="vas-reels">
          <div className="vas-reels-stage">
            <div className="vas-reels-media">
              {imgSrc ? <img src={imgSrc} alt={save.title} onError={handleImgError} /> : <div className="vas-img-placeholder">Reels Media</div>}
            </div>
            <div className="vas-reels-scrim-top" />
            <div className="vas-reels-scrim-bot" />
            <div className="vas-reels-top">
              {IC.back}
              <span className="vas-reels-nav-title">Reels</span>
              <span className="vas-reels-nav-muted">Friends</span>
              <span className="vas-reels-friends"><i /><i /><i /></span>
            </div>
            <div className="vas-reels-rail">
              <div className="vas-reels-stat">{IC.heart}<span>14.5K</span></div>
              <div className="vas-reels-stat">{IC.comment}<span>46</span></div>
              <div className="vas-reels-stat">{IC.send}<span>167</span></div>
              <div className="vas-reels-stat">{IC.bookmark}<span>154</span></div>
            </div>
            <div className="vas-reels-bottom">
              <div className="vas-reels-author">
                <div className="vas-reels-avatar"><div className="vas-reels-avatar-inner">SC</div></div>
                <span className="vas-reels-handle">sydneycoastalwalks</span>
                <span className="vas-reels-follow">Follow</span>
              </div>
              <p className="vas-reels-caption">{save.title} — {body}</p>
            </div>
          </div>
          <div className="vas-reels-commentbar">
            <div className="vas-reels-comment-pill">Add comment...</div>
          </div>
        </div>
      )}

      {app === 'youtube' && (
        <div className="vas-yt">
          <div className="vas-yt-player">
            {imgSrc ? <img src={imgSrc} alt={save.title} onError={handleImgError} /> : <div className="vas-img-placeholder">YouTube Video</div>}
            <div className="vas-yt-caption">{save.title}</div>
          </div>
          <div className="vas-yt-sheet">
            <div className="vas-yt-head">
              <strong style={{ fontSize: 17 }}>Comments</strong>
              {IC.close}
            </div>
            <div className="vas-yt-comments">
              <div className="vas-yt-cmt">
                <span className="vas-yt-av">S</span>
                <div>
                  <div className="vas-yt-meta">@sydneyeats · 1d ago</div>
                  <div className="vas-yt-text">{body}</div>
                  <div className="vas-yt-actions">{IC.thumbUp} 135 &nbsp; {IC.comment} 4</div>
                </div>
              </div>
              <div className="vas-yt-cmt">
                <span className="vas-yt-av" style={{ background: '#3b7ddd' }}>O</span>
                <div>
                  <div className="vas-yt-meta">@oliviatravels · {dateLabel}</div>
                  <div className="vas-yt-text">Saved this right next to our Bondi morning walk!</div>
                  <div className="vas-yt-actions">{IC.thumbUp} 18 &nbsp; {IC.comment} 1</div>
                </div>
              </div>
            </div>
          </div>
          <div className="vas-yt-inputbar">
            <div className="vas-yt-input">Add a comment...</div>
            {IC.heart}
          </div>
        </div>
      )}

      {app === 'notes' && (
        <div className="vas-notes">
          <div className="vas-notes-top">
            <span className="vas-glass-btn">{IC.back}</span>
            <span className="vas-glass-pill">{IC.share}{IC.more}</span>
          </div>
          <div className="vas-notes-date">{dateLabel}</div>
          <div className="vas-notes-body">
            <h2 className="vas-notes-title">{save.title}</h2>
            <p className="vas-notes-para">{body}</p>
            <p className="vas-notes-para">Saved via {save.sourceApp || 'Notes'}</p>
          </div>
          <div className="vas-notes-toolbar">
            <span className="vas-glass-pill">{IC.checklist}{IC.clip}{IC.sparkle}</span>
            <span className="vas-glass-btn">{IC.compose}</span>
          </div>
        </div>
      )}

      {app === 'safari' && (
        <div className="vas-safari">
          <div className="vas-safari-header">
            <span className="vas-safari-brand">
              <span className="vas-safari-logo">{(save.sourceApp || 'S').slice(0, 1).toUpperCase()}</span>
              {save.sourceApp || 'Safari Reader'}
            </span>
            <svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="#111827" strokeWidth="1.8" strokeLinecap="round">
              <path d="M1 1H19M1 7H19M1 13H19" />
            </svg>
          </div>
          <div className="vas-safari-body">
            <div className="vas-safari-card">
              <div className="vas-safari-badges">
                <span className="vas-safari-num">1</span>
                <span className="vas-safari-tag">{(save.intents?.[0] || save.kind || 'guide').toLowerCase()}</span>
              </div>
              <h1 className="vas-safari-h1">{save.title}</h1>
              <p className="vas-safari-lead">{body}</p>
              {imgSrc && (
                <div className="vas-safari-hero-img">
                  <img src={imgSrc} alt={save.title} onError={handleImgError} />
                </div>
              )}
              <div className="vas-safari-callout">Saved on {dateLabel} · Ready in Spotial</div>
            </div>
            <div className="vas-safari-section">
              <h2 className="vas-safari-h2">Highlights in context</h2>
              <p className="vas-safari-lead">{save.body || body}</p>
            </div>
          </div>
          <div className="vas-safari-domain-pill">
            {save.sourceApp?.toLowerCase().includes('safari') ? 'broadsheet.com.au' : `${(save.sourceApp || 'web').toLowerCase()}.com`}
          </div>
        </div>
      )}

      <div className="vas-home-bar" aria-hidden="true" />
    </div>
  );
}
