import React from 'react';
import './design-system.css';

export default function ExploreView({ items }){
  return (
    <div style={{padding:20}}>
      <h2>Explore</h2>
      <div className="explore-viewport">
        {items && items.length ? items.map((it)=> (
          <div key={it.id} className="explore-item">
            <div style={{width:'80%',height:'80%',borderRadius:16,overflow:'hidden',boxShadow:'var(--shadow-lg)'}}>
              {it.video ? <video src={it.video} style={{width:'100%',height:'100%'}} controls muted loop /> : <img src={it.image} alt="explore" style={{width:'100%',height:'100%',objectFit:'cover'}} />}
            </div>
            <div className="explore-overlay">
              <div className="circle-btn">❤</div>
              <div className="circle-btn">💬</div>
              <div className="circle-btn">↗</div>
            </div>
            <div style={{position:'absolute',left:24,bottom:24,color: 'white'}}>
              <strong>{it.username}</strong>
              <div className="hint">{it.caption}</div>
            </div>
          </div>
        )) : (
          <div className="panel" style={{padding:40}}>No items</div>
        )}
      </div>
    </div>
  );
}
