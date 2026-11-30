import React from 'react';
import './design-system.css';

export function PostCard({ post, onLike, onComment }){
  return (
    <article className="post-card">
      <div className="post-meta">
        <div className="avatar-sm">{post.authorInitials || 'AR'}</div>
        <div style={{flex:1}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <strong>{post.authorName}</strong>
            <span className="hint">{post.timestamp}</span>
          </div>
          <p className="hint" style={{marginTop:6}}>{post.subtitle}</p>
        </div>
      </div>

      <div>
        {post.image ? <img src={post.image} alt="post" style={{width:'100%',borderRadius:10}} /> : <p style={{color:'var(--muted)'}}>{post.body}</p>}
      </div>

      <div className="post-actions">
        <button className="action-btn" onClick={onLike}>❤ {post.likes || 0}</button>
        <button className="action-btn" onClick={onComment}>💬 {post.comments || 0}</button>
        <button className="action-btn">↗</button>
      </div>
    </article>
  );
}
