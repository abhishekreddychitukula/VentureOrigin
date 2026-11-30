import React from 'react';
import { PostCard } from './PostCard';
import './design-system.css';

export default function HomeFeed({ posts, onLike, onComment }){
  return (
    <section className="main-content">
      <div className="header-bar">
        <div style={{display:'flex',flexDirection:'column'}}>
          <h2 style={{margin:0}}>Home</h2>
          <div className="hint">Feed from people you follow</div>
        </div>
        <div className="search-input">
          <span>⌕</span>
          <input placeholder="Search ideas or people" />
        </div>
      </div>

      <div style={{marginTop:18}}>
        {posts?.length ? (
          <div className="posts-grid">
            {posts.map((p)=> <PostCard key={p.id} post={p} onLike={()=>onLike(p)} onComment={()=>onComment(p)} />)}
          </div>
        ) : (
          <div className="panel" style={{textAlign:'center',padding:40}}>
            <p className="hint">No posts yet. Follow people to fill your feed.</p>
          </div>
        )}
      </div>
    </section>
  );
}
