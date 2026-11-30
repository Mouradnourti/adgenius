import React from 'react'
import { ArrowRight, ArrowUpRight, Bookmark, ChevronRight, Film, Plus, Sparkles, Star, Zap } from 'lucide-react'
import { TOOLS, toolById } from '../tools'
import { ToolIcon } from './Layout'

const SAMPLES = [
  { title: 'Glow Ritual Skincare', type: 'Example: video script', tool: 'script', letter: 'G', color: 'sample-one' },
  { title: 'Everyday Essentials', type: 'Example: social media copy', tool: 'copy', letter: 'E', color: 'sample-two' },
  { title: 'The Morning Edit', type: 'Example: Flow video prompt', tool: 'flow', letter: 'M', color: 'sample-three' },
]

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

function ActivityChart({ perDay }) {
  const max = Math.max(1, ...perDay.map((d) => d.count))
  return (
    <div className="activity-chart" role="img" aria-label={`Generations over the last 14 days: ${perDay.map((d) => d.count).join(', ')}`}>
      {perDay.map((d, i) => (
        <div className="bar-col" key={d.date} title={`${new Date(d.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}: ${d.count}`}>
          <span className="bar" style={{ height: `${Math.max(4, (d.count / max) * 100)}%` }} data-today={i === perDay.length - 1 || undefined} />
          <small>{i % 2 === 1 ? '' : new Date(d.date).getDate()}</small>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard({ ctx }) {
  const { user, creatives, stats, favorites, go, setModal } = ctx
  const recent = creatives.slice(0, 4)
  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR CREATIVE WORKSPACE</div>
          <h1>{greeting()}, {user ? user.name : 'there'} <span className="wave">✳</span></h1>
          <p>{user ? 'Ready to create something great today?' : 'Try any tool now. Sign in to save your work.'}</p>
        </div>
        <button className="primary quick" onClick={() => go('script')}><Plus size={17} /> Quick generate</button>
      </div>

      <section className="hero">
        <div className="hero-content">
          <div className="hero-badge"><Sparkles size={13} /> YOUR AI CREATIVE PARTNER</div>
          <h2>Big ideas.<br /><span>Better ads.</span></h2>
          <p>Scripts, ad copy, Google Flow prompts and footage ideas, in English, French or Moroccan Darija, in minutes.</p>
          <button onClick={() => go('script')}>Start creating <ArrowRight size={16} /></button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
          <span className="art-star a">✳</span><span className="art-star b">✦</span><span className="art-star c">✧</span>
          <div className="art-tile back"><div className="mini-lines"><i /><i /><i /></div></div>
          <div className="art-tile front"><div className="art-top"><span>✦</span><small>CREATIVE STUDIO</small><i>•••</i></div><div className="art-main"><span>✳</span></div><div className="art-lines"><i /><i /></div><div className="art-footer"><span /><span /><span /></div></div>
          <div className="floating-pill"><span>✦</span> Made with AI</div>
        </div>
      </section>

      <div className="stats">
        <button className="stat" onClick={() => go('script')}><div className="stat-icon lavender"><Zap size={19} /></div><div><span>Generations</span><strong>{stats?.total ?? 0}</strong></div><ArrowUpRight size={16} /></button>
        <button className="stat" onClick={() => go('library')}><div className="stat-icon peach"><Bookmark size={19} /></div><div><span>Saved creatives</span><strong>{stats?.saved ?? 0}</strong></div><ArrowUpRight size={16} /></button>
        <button className="stat" onClick={() => go('library')}><div className="stat-icon mint"><Star size={19} /></div><div><span>Favorites</span><strong>{String(stats?.favorites ?? 0).padStart(2, '0')}</strong></div><ArrowUpRight size={16} /></button>
      </div>

      {user && stats && (
        <section className="panel activity">
          <div className="panel-heading">
            <div><h2>Your activity</h2><p>Generations over the last 14 days.</p></div>
            <div className="tool-usage">
              {TOOLS.map((t) => <span key={t.id} className={`usage-pill ${t.color}`}><t.icon size={13} /> {stats.byTool[t.id]}</span>)}
            </div>
          </div>
          <ActivityChart perDay={stats.perDay} />
        </section>
      )}

      <div className="section-heading">
        <div><div className="section-kicker">YOUR CREATIVE TOOLKIT</div><h2>What will you create today?</h2><p>Everything you need to bring your next campaign to life.</p></div>
        <span className="tool-count">✦ &nbsp; 4 AI-powered tools</span>
      </div>
      <div className="tool-grid">
        {TOOLS.map((t) => (
          <button className="tool-card" key={t.id} onClick={() => go(t.id)}>
            <div className="card-top"><ToolIcon tool={t} size={21} /><span className="card-arrow"><ArrowUpRight size={17} /></span></div>
            <div className="card-text"><h3>{t.short}</h3><p>{t.desc}</p></div>
            <div className="card-bottom"><span className={`tag ${t.color}`}>{t.tag}</span><span className="try-link">Try tool <ArrowRight size={13} /></span></div>
          </button>
        ))}
      </div>

      <button className="video-banner" onClick={() => go('video')}>
        <span className="video-banner-icon"><Film size={22} /></span>
        <span className="video-banner-text"><strong>New: turn your scripts into videos</strong><small>Animated captions, your product photo, brand colours and music, exported as an MP4 ready for Reels and TikTok.</small></span>
        <span className="try-link">Open Video Builder <ArrowRight size={14} /></span>
      </button>

      <div className="bottom-grid">
        <section className="panel projects">
          <div className="panel-heading">
            <div><h2>Recent projects</h2><p>{recent.length ? 'Your latest saved creatives.' : 'Examples to get you started.'}</p></div>
            <button className="text-button" onClick={() => go('library')}>View library <ArrowRight size={15} /></button>
          </div>
          {(recent.length ? recent : SAMPLES).map((c, i) => (
            <button className="project-row" key={c.id || c.title}
              onClick={() => (c.id ? setModal({ type: 'view', creative: c }) : go(c.tool))}>
              <span className={`project-thumb ${c.color || ['sample-one', 'sample-two', 'sample-three'][i % 3]}`}>{c.letter || c.title[0].toUpperCase()}</span>
              <span className="project-name"><strong>{c.title}</strong><small>{c.type || toolById(c.tool)?.short}</small></span>
              <span className="project-date">{c.created_at ? new Date(c.created_at + 'Z').toLocaleDateString() : 'Example'}</span>
              <ChevronRight size={16} />
            </button>
          ))}
        </section>
        <section className="panel favorites-panel">
          <div className="panel-heading"><div><h2>Favorite tools</h2><p>Pick up right where you left off.</p></div><Star size={18} className="muted" /></div>
          {favorites.length ? favorites.map((id) => {
            const t = toolById(id)
            return t && (
              <button className="favorite-row" key={id} onClick={() => go(id)}>
                <ToolIcon tool={t} size={18} /><span><strong>{t.short}</strong><small>Ready when you are</small></span><ArrowUpRight size={16} />
              </button>
            )
          }) : <p className="empty-small">Star a tool to find it here.</p>}
        </section>
      </div>
      <footer>Made for ideas that move people. <span>✦</span> <b>AdGenius</b></footer>
    </>
  )
}
