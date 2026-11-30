import React, { useState } from 'react';
import './design-system.css';

export default function MessagesView({ conversations, onSelectConv }){
  const [selected, setSelected] = useState(null);
  const [msgDraft, setMsgDraft] = useState('');

  const activeConv = selected ? conversations?.find(c=> c.id === selected) : null;

  return (
    <div style={{padding:20, height:'calc(100vh - 200px)'}}>
      <div className="messages-shell">
        <div className="conversations">
          <h3 style={{margin:'0 0 12px 0'}}>Messages</h3>
          {conversations?.length ? conversations.map(c=> (
            <div key={c.id} className="conversation-item" onClick={()=>setSelected(c.id)} style={{background: selected===c.id? 'rgba(255,255,255,0.04)' : 'transparent'}}>
              <div style={{width:44, height:44, borderRadius:10, background:'linear-gradient(135deg,var(--accent-2),var(--accent))', display:'grid', placeItems:'center', color:'#fff', fontWeight:700, fontSize:14}}>{c.avatar}</div>
              <div>
                <div style={{fontSize:14}}>{c.name}</div>
                <div className="hint">{c.lastMsg}</div>
              </div>
            </div>
          )) : <p className="hint">No conversations yet</p>}
        </div>

        {activeConv ? (
          <div className="chat-window">
            <div style={{padding:12, borderBottom:'1px solid rgba(255,255,255,0.03)', fontSize:16}}><strong>{activeConv.name}</strong></div>
            <div className="messages">
              {activeConv.messages?.map((m,i)=> <div key={i} className={`msg-bubble ${m.sent? 'self' : ''}`}>{m.text}</div>)}
            </div>
            <div style={{display:'flex', gap:8, padding:12}}>
              <input value={msgDraft} onChange={e=> setMsgDraft(e.target.value)} placeholder="Write a message..." style={{flex:1, background:'var(--glass)', border:'1px solid rgba(255,255,255,0.03)', borderRadius:10, padding:8, color:'var(--text)', outline:'none'}} />
              <button style={{background:'linear-gradient(90deg,var(--accent),var(--accent-2))', color:'#fff', border:0, borderRadius:10, padding:'8px 16px', cursor:'pointer'}}>Send</button>
            </div>
          </div>
        ) : (
          <div className="panel" style={{display:'grid', placeItems:'center', padding:40}}><p className="hint">Select a conversation</p></div>
        )}
      </div>
    </div>
  );
}
