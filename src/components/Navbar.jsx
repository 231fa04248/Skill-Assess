import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Navbar(){
  const navigate = useNavigate();
  const role = localStorage.getItem('role');
  const email = localStorage.getItem('userEmail');

  const handleLogout = ()=>{
    localStorage.clear();
    navigate('/');
  }

  return (
    <div className="navbar">
      <div className="nav-left">
        <div className="brand" onClick={()=>navigate('/dashboard')}>ExamPortal</div>
        <div className="nav-links">
          <button className="btn ghost" onClick={()=>navigate('/dashboard')}>Dashboard</button>
          <button className="btn ghost" onClick={()=>navigate('/dashboard')}>Take Exam</button>
          <button className="btn ghost" onClick={()=>navigate('/analytics')}>Analytics</button>
          {(role==='admin' || role==='examiner') && (<button className="btn ghost" onClick={()=>navigate('/grader')}>Grader</button>)}
          {role==='admin' && (<button className="btn ghost" onClick={()=>navigate('/admin')}>Admin</button>)}
        </div>
      </div>

      <div className="nav-right">
        <small style={{color:'#fff',marginRight:12}}>{email || ''}</small>
        <button className="btn" onClick={handleLogout}>Logout</button>
      </div>
    </div>
  )
}
