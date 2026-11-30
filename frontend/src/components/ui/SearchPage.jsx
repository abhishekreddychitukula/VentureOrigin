import React, { useState } from 'react';
import './design-system.css';

export default function SearchPage({ onSearch, onSelectUser }){
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({users:[], ideas:[]});

  const handleChange = (e)=> {
    setQuery(e.target.value);
    if(e.target.value.trim()) {
      // Mock search
      setResults({
        users: [{id:1, name:'Abhishek Reddy', role:'Innovator', email:'abhishek@mail.com'}, {id:2, name:'Abhilash Singh', role:'Freelancer', email:'abhilash@mail.com'}].filter(u=> u.name.toLowerCase().includes(e.target.value.toLowerCase())),
        ideas: [{id:1, title:'AI Chatbot', desc:'Build an intelligent customer support bot'}, {id:2, title:'AI Analytics', desc:'Real-time insights for SaaS'}].filter(i=> i.title.toLowerCase().includes(e.target.value.toLowerCase()))
      });
    } else {
      setResults({users:[], ideas:[]});
    }
  };

  return (
    <section className="main-content">
      <div className="header-bar">
        <h2 style={{margin:0}}>Search</h2>
      </div>

      <div style={{marginTop:18, maxWidth:800}}>
        <div className="search-input" style={{width:'100%'}}>
          <span>⌕</span>
          <input value={query} onChange={handleChange} placeholder="Search users, ideas, projects..." style={{fontSize:16}} />
        </div>

        {query.trim() && (
          <div style={{marginTop:24}}>
            {results.users?.length > 0 && (
              <div style={{marginBottom:32}}>
                <h3 style={{color:'var(--muted)', fontSize:12, textTransform:'uppercase', marginBottom:12}}>People</h3>
                <div style={{display:'flex', flexDirection:'column', gap:8}}>
                  {results.users.map(u=> (
                    <div key={u.id} className="panel" style={{display:'flex', alignItems:'center', gap:12, cursor:'pointer', padding:12}} onClick={()=> onSelectUser(u)}>
                      <div style={{width:48, height:48, borderRadius:10, background:'linear-gradient(135deg,var(--accent-2),var(--accent))', display:'grid', placeItems:'center', color:'#fff', fontWeight:700}}>{u.name[0]}</div>
                      <div style={{flex:1}}>
                        <strong>{u.name}</strong>
                        <div className="hint">{u.role} · {u.email}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {results.ideas?.length > 0 && (
              <div>
                <h3 style={{color:'var(--muted)', fontSize:12, textTransform:'uppercase', marginBottom:12}}>Ideas</h3>
                <div style={{display:'flex', flexDirection:'column', gap:8}}>
                  {results.ideas.map(i=> (
                    <div key={i.id} className="panel" style={{cursor:'pointer', padding:12}}>
                      <strong>{i.title}</strong>
                      <div className="hint">{i.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!query.trim() && (
          <div className="panel" style={{textAlign:'center', padding:40, marginTop:24}}>
            <p className="hint">Start typing to search for people and ideas</p>
          </div>
        )}
      </div>
    </section>
  );
}
