import React from 'react';
import './design-system.css';

export default function ProfilePage({ user, onFollow, onMessage, onEditProfile, isOwnProfile }){
  return (
    <section className="main-content" style={{maxWidth:900}}>
      {/* Banner */}
      <div style={{width:'100%',height:200,borderRadius:14,background:'linear-gradient(135deg,#6c5ce7,#4f8cff)',marginBottom:-60,position:'relative',zIndex:0}}></div>

      <div className="panel" style={{paddingTop:80, marginTop:0}}>
        {/* Profile header */}
        <div style={{display:'flex', gap:24, alignItems:'flex-start'}}>
          <div style={{width:140, height:140, borderRadius:14, background:'linear-gradient(135deg,#4f8cff,#6c5ce7)', display:'grid', placeItems:'center', fontSize:48, color:'#fff', fontWeight:800, flexShrink:0}}>
            {user?.firstname ? user.firstname[0] : 'U'}
          </div>
          <div style={{flex:1}}>
            <div style={{display:'flex', alignItems:'center', gap:16}}>
              <div>
                <h2 style={{margin:0}}>{user?.firstname} {user?.lastname}</h2>
                <div className="hint" style={{marginTop:4}}>@{user?.email?.split('@')[0]}</div>
              </div>
              {isOwnProfile ? (
                <button onClick={onEditProfile} style={{marginLeft:'auto',background:'var(--glass)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:10,padding:'8px 16px',color:'var(--text)',cursor:'pointer'}}>Edit Profile</button>
              ) : (
                <div style={{marginLeft:'auto', display:'flex', gap:8}}>
                  <button onClick={onFollow} style={{background:'linear-gradient(90deg,var(--accent),var(--accent-2))',color:'#fff',border:0,borderRadius:10,padding:'8px 16px',cursor:'pointer'}}>Follow</button>
                  <button onClick={onMessage} style={{background:'var(--glass)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:10,padding:'8px 16px',color:'var(--text)',cursor:'pointer'}}>Message</button>
                </div>
              )}
            </div>

            <p style={{marginTop:14, color:'var(--muted)'}}>{user?.bio || 'Building the future | SaaS founder | Always shipping'}</p>

            {/* Stats */}
            <div style={{display:'flex', gap:24, marginTop:16}}>
              <div>
                <strong style={{fontSize:18}}>1,234</strong>
                <div className="hint" style={{fontSize:12}}>Followers</div>
              </div>
              <div>
                <strong style={{fontSize:18}}>567</strong>
                <div className="hint" style={{fontSize:12}}>Following</div>
              </div>
              <div>
                <strong style={{fontSize:18}}>89</strong>
                <div className="hint" style={{fontSize:12}}>Posts</div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs / sections */}
        <div style={{marginTop:24, borderTop:'1px solid rgba(255,255,255,0.03)', paddingTop:16}}>
          <div style={{display:'flex', gap:16, marginBottom:20}}>
            <div style={{paddingBottom:8, borderBottom:'2px solid var(--accent)', cursor:'pointer'}}>Posts</div>
            <div style={{paddingBottom:8, color:'var(--muted)', cursor:'pointer'}}>Projects</div>
            <div style={{paddingBottom:8, color:'var(--muted)', cursor:'pointer'}}>Activity</div>
          </div>

          {/* Posts grid */}
          <div className="posts-grid">
            {[1,2,3,4,5,6].map(i=> (
              <div key={i} style={{height:280, borderRadius:12, background:'var(--glass)', border:'1px solid rgba(255,255,255,0.03)', overflow:'hidden', cursor:'pointer'}}>
                <div style={{width:'100%', height:'100%', background:`linear-gradient(135deg,hsla(${i*60},100%,50%,0.3),hsla(${i*60+30},100%,60%,0.3))`, display:'grid', placeItems:'center', fontSize:32}}>📌</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
