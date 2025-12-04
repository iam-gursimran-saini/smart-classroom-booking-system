import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';

// --- CONFIGURATION ---
const API_URL = 'http://localhost:8000';
const WS_URL = 'ws://localhost:8000/ws';

// --- SVG ICONS ---
const CheckIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>;
const XIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>;
const LogOutIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>;
const UserIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>;
const AlertCircleIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>;
const UploadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>;
const GridIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>;
const ListIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>;
const SettingsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>;
const ZapIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>;


// --- STYLES ---
const GlobalStyles = () => (
    <style>{`
        :root {
            --bg-primary: #f8f9fa; --bg-secondary: #ffffff; --text-primary: #212529; --text-secondary: #6c757d;
            --accent-primary: #0052cc; --accent-secondary: #e6f0ff; --border-color: #dee2e6; --shadow-sm: 0 1px 3px rgba(0,0,0,0.05);
            --shadow-md: 0 4px 6px rgba(0,0,0,0.1); --radius-md: 8px; --radius-lg: 16px; --status-available: #28a745;
            --status-available-bg: #eaf6ec; --status-scheduled: #ffc107; --status-scheduled-bg: #fff8e1; --status-confirmed: #007bff;
            --status-confirmed-bg: #e6f2ff; --status-approved: #6f42c1; --status-approved-bg: #f0ebf9; --status-pending: #fd7e14;
            --status-pending-bg: #fff4e8; --status-rejected: #dc3545; --status-rejected-bg: #fbebee;
        }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes slideOutRight { from { transform: translateX(0); } to { transform: translateX(110%); } }
        @keyframes spinner { to { transform: rotate(360deg); } }
        body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: var(--bg-primary); margin: 0; color: var(--text-primary); }
        .login-wrapper { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); }
        .login-container { width: 100%; max-width: 400px; padding: 3rem 2.5rem; background: var(--bg-secondary); border-radius: var(--radius-lg); box-shadow: var(--shadow-md); text-align: center; animation: fadeIn 0.5s ease-out; }
        .login-container h1 { font-size: 1.8rem; font-weight: 700; margin-bottom: 0.5rem; }
        .login-container p { color: var(--text-secondary); margin-bottom: 2rem; }
        .login-form { width: 100%; }
        .login-form input,
        .login-form select {
            width: 100%; padding: 12px 15px; margin-bottom: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); 
            background-color: var(--bg-primary); box-sizing: border-box; transition: border-color 0.2s, box-shadow 0.2s;
            -moz-appearance: none; -webkit-appearance: none; appearance: none;
        }
        .login-form input:focus,
        .login-form select:focus { 
            outline: none; border-color: var(--accent-primary); box-shadow: 0 0 0 3px var(--accent-secondary); 
        }
        .login-error { color: var(--status-rejected); margin-top: 1rem; font-size: 0.9rem; }
        .btn { padding: 12px 20px; border: none; background-color: var(--accent-primary); color: white; border-radius: var(--radius-md); cursor: pointer; font-size: 1rem; font-weight: 600; transition: all 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
        .btn:hover { transform: translateY(-2px); box-shadow: 0 2px 4px rgba(0,82,204,0.3); }
        .btn:disabled { background-color: #ccc; cursor: not-allowed; transform: none; box-shadow: none; }
        .btn-secondary { background-color: #6c757d; }
        .btn-secondary:hover { background-color: #5a6268; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
        .btn-primary { width: 100%; }
        .btn.btn-primary { background-color: var(--accent-primary); } /* Active state */
        .btn.btn-secondary { background-color: var(--bg-secondary); color: var(--text-primary); border: 1px solid var(--border-color); } /* Inactive state */
        .btn.btn-secondary:hover { background-color: var(--bg-primary); transform: none; box-shadow: none; }
        .btn-logout { background: none; color: var(--text-secondary); border: 1px solid var(--border-color); }
        .btn-logout:hover { background-color: var(--bg-primary); color: var(--text-primary); transform: none; box-shadow: none; }
        .btn-approve { background-color: var(--status-available); }
        .btn-reject { background-color: var(--status-rejected); }
        .btn-generate {
            background-color: var(--status-pending);
            color: white;
            width: 100%;
        }
        @media (min-width: 768px) {
            .btn-generate {
                width: auto;
            }
        }
        .btn-generate:hover {
            background-color: #e67e22;
            box-shadow: 0 2px 4px rgba(253, 126, 20, 0.3);
        }
        
        .container { max-width: 1600px; margin: 2rem auto; padding: 0 2rem; animation: fadeIn 0.5s ease-out; }
        .app-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border-color); gap: 1rem; }
        .app-header h1 { font-size: 1.5rem; font-weight: 700; margin: 0; }
        .app-header .user-info { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
        .app-header .user-info span {
            display: none;
        }
        @media (min-width: 1024px) {
            .app-header .user-info span {
                display: inline;
            }
        }
        .user-badge { display: flex; align-items: center; gap: 0.5rem; background-color: var(--bg-secondary); padding: 8px 12px; border-radius: var(--radius-md); border: 1px solid var(--border-color); font-weight: 500;}
        .sub-header { text-align: left; color: var(--text-secondary); margin-bottom: 2rem; font-size: 1.2rem; font-weight: 500; }
        .fullscreen-status { display: flex; justify-content: center; align-items: center; min-height: 100vh; flex-direction: column; gap: 1rem; }
        .spinner { width: 48px; height: 48px; border: 4px solid var(--accent-secondary); border-top-color: var(--accent-primary); border-radius: 50%; animation: spinner 0.8s linear infinite; }
        .error-message { color: var(--status-rejected); background-color: var(--status-rejected-bg); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--status-rejected); }
        .hod-dashboard { background-color: var(--bg-secondary); border-radius: var(--radius-lg); padding: 1.5rem 2rem; margin-bottom: 2.5rem; box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); }
        .hod-dashboard h2 { font-size: 1.3rem; margin-bottom: 1.5rem; }
        .hod-dashboard h3 { margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color); }
        .pending-list { list-style-type: none; padding: 0; margin: 0; }
        .pending-item { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; padding: 1rem 0; border-bottom: 1px solid var(--border-color); transition: background-color 0.2s; gap: 1rem; }
        .pending-item:last-child { border-bottom: none; }
        .pending-details { font-size: 0.95rem; }
        .pending-actions { display: flex; align-items: center; gap: 1rem; }
        .pending-actions .btn { padding: 8px 12px; font-size: 0.9rem; }
        .grid-container { display: grid; grid-template-columns: 120px repeat(6, 1fr); gap: 12px; background-color: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); }
        .grid-header { font-weight: 600; padding: 1rem; text-align: center; color: var(--text-secondary); font-size: 0.9rem; }
        .room-header { font-weight: 600; display: flex; align-items: center; justify-content: center; background-color: var(--bg-primary); border-radius: var(--radius-md); }
        .booking-card { border-radius: var(--radius-md); padding: 1rem; min-height: 110px; display: flex; flex-direction: column; justify-content: space-between; border-left: 4px solid transparent; position: relative; overflow: hidden; transition: all 0.3s ease; cursor: pointer; animation: slideInUp 0.5s ease-out both; }
        .booking-card:hover { transform: scale(1.03); box-shadow: var(--shadow-md); z-index: 10; }
        .card-content { flex-grow: 1; display: flex; flex-direction: column; }
        .card-subject { font-weight: 600; font-size: 1rem; margin-bottom: 4px; }
        .card-teacher { font-size: 0.85rem; color: var(--text-secondary); }
        .card-status-badge { font-size: 0.75rem; font-weight: 600; padding: 3px 8px; border-radius: 12px; align-self: flex-start; margin-bottom: auto; }
        .card-actions { opacity: 0; visibility: hidden; transform: translateY(10px); transition: all 0.2s ease-in-out; position: absolute; bottom: 1rem; left: 1rem; right: 1rem; }
        .booking-card:hover .card-actions { opacity: 1; visibility: visible; transform: translateY(0); }
        .card-actions .btn { width: 100%; padding: 8px; font-size: 0.9rem; }
        .booking-card.has-action:hover .card-content { opacity: 0.1; }
        .booking-card.rejected { text-decoration: line-through; opacity: 0.7; }
        .booking-card.available { border-color: var(--status-available); background-color: var(--status-available-bg); }
        .booking-card.scheduled { border-color: var(--status-scheduled); background-color: var(--status-scheduled-bg); }
        .booking-card.confirmed { border-color: var(--status-confirmed); background-color: var(--status-confirmed-bg); }
        .booking-card.approved { border-color: var(--status-approved); background-color: var(--status-approved-bg); }
        .booking-card.pending { border-color: var(--status-pending); background-color: var(--status-pending-bg); }
        .booking-card.rejected { border-color: var(--status-rejected); background-color: var(--status-rejected-bg); }
        .status-badge-available, .status-badge-released { color: var(--status-available); background-color: white; }
        .status-badge-scheduled { color: var(--status-scheduled); background-color: white; }
        .status-badge-confirmed { color: var(--status-confirmed); background-color: white; }
        .status-badge-approved { color: var(--status-approved); background-color: white; }
        .status-badge-pending { color: var(--status-pending); background-color: white; }
        .status-badge-rejected { color: var(--status-rejected); background-color: white; }
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000; animation: fadeIn 0.3s; }
        .modal-content { background: white; padding: 2rem; border-radius: var(--radius-lg); width: 100%; max-width: 450px; box-shadow: var(--shadow-md); animation: slideInUp 0.4s; }
        .modal-content h2 { margin-top: 0; }
        .modal-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1.5rem; }
        .toast-container { position: fixed; top: 1rem; right: 1rem; z-index: 1001; display: flex; flex-direction: column; gap: 0.5rem; }
        .toast { display: flex; align-items: center; gap: 1rem; padding: 1rem; border-radius: var(--radius-md); color: white; box-shadow: var(--shadow-md); animation: slideInRight 0.3s, slideOutRight 0.3s 2.7s; }
        .toast.success { background-color: var(--status-available); }
        .toast.error { background-color: var(--status-rejected); }
        .toast.info { background-color: var(--status-confirmed); }
    `}</style>
);


// --- HELPER MAPPING ---
const statusMap = { AVAILABLE: { className: 'available', label: 'Available' }, RELEASED: { className: 'available', label: 'Available' }, SCHEDULED: { className: 'scheduled', label: 'Scheduled' }, CONFIRMED: { className: 'confirmed', label: 'Confirmed' }, APPROVED: { className: 'approved', label: 'Approved' }, PENDING: { className: 'pending', label: 'Pending' }, REJECTED: { className: 'rejected', label: 'Rejected' } };

// --- CHILD COMPONENTS ---
const Toast = ({ message, type, onDismiss }) => { useEffect(() => { const timer = setTimeout(onDismiss, 3000); return () => clearTimeout(timer); }, [onDismiss]); const icon = { success: <CheckIcon />, error: <XIcon />, info: <AlertCircleIcon /> }[type]; return (<div className={`toast ${type}`} onClick={onDismiss}>{icon}{message}</div>); };
const Modal = ({ isOpen, onClose, children }) => { if (!isOpen) return null; return (<div className="modal-overlay" onClick={onClose}><div className="modal-content" onClick={e => e.stopPropagation()}>{children(onClose)}</div></div>); };
const LoginScreen = ({ onLoginSuccess, onLoginError, loginError }) => { const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const handleSubmit = async (e) => { e.preventDefault(); onLoginError(''); try { const fd = new URLSearchParams(); fd.append('username', email); fd.append('password', password); const res = await axios.post(`${API_URL}/token`, fd); onLoginSuccess(res.data.access_token); } catch (err) { onLoginError("Invalid credentials. Please try again."); } }; return ( <div className="login-wrapper"><div className="login-container"><h1>Classroom Scheduler</h1><p>Sign in to manage and book classrooms</p><form onSubmit={handleSubmit} className="login-form"><input type="email" placeholder="Email (e.g., hod@dav.com)" value={email} onChange={(e) => setEmail(e.target.value)} required /><input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required /><button type="submit" className="btn btn-primary">Login</button></form>{loginError && <p className="login-error">{loginError}</p>}</div></div> ); };

// This component now *only* shows pending requests
const HodDashboard = ({ requests, onApprove, onReject }) => ( 
    <div className="hod-dashboard">
        <h2>Pending Booking Requests</h2>
        {requests.length === 0 ? <p>No pending requests.</p> : (<ul className="pending-list">{requests.map(req => (<li key={req.booking_id} className="pending-item"><div className="pending-details"><strong>{req.subject}</strong> requested by <strong>{req.requested_by}</strong><br /><span style={{ color: 'var(--text-secondary)' }}>Room {req.room_number}, {req.booking_date} at {req.start_time}</span></div><div className="pending-actions"><button onClick={() => onApprove(req.booking_id)} className="btn btn-approve"><CheckIcon /> Approve</button><button onClick={() => onReject(req.booking_id)} className="btn btn-reject"><XIcon /> Reject</button></div></li>))}</ul>)}
    </div> 
); 

const BookingCard = ({ slot, currentUser, onConfirm, onRequest, style }) => { const { status, subject, teacher, booking_id } = slot; const statusInfo = statusMap[status] || { className: '', label: status }; const actionButton = useMemo(() => { if (status === 'SCHEDULED' && currentUser?.name === teacher) { return <button onClick={() => onConfirm(booking_id)} className="btn btn-approve"><CheckIcon /> Confirm</button>; } if (status === 'AVAILABLE' || status === 'RELEASED') { return <button onClick={() => onRequest(slot)} className="btn"><PlusIcon /> Request</button>; } return null; }, [status, currentUser, teacher, booking_id, onConfirm, onRequest, slot]); return ( <div className={`booking-card ${statusInfo.className} ${actionButton ? 'has-action' : ''}`} style={style}><div className="card-content"><span className={`card-status-badge status-badge-${statusInfo.className}`}>{statusInfo.label}</span><div style={{ marginTop: 'auto' }}><div className="card-subject">{subject || ''}</div><div className="card-teacher">{teacher || ''}</div></div></div>{actionButton && (<div className="card-actions">{actionButton}</div>)}</div> ); };
const MyScheduleView = ({ schedule, onConfirm }) => ( <div className="hod-dashboard"><h2>My Schedule for Today</h2>{schedule.length === 0 ? <p>You have no classes or bookings for today.</p> : (<ul className="pending-list">{schedule.map(slot => (<li key={slot.booking_id || slot.lecture_id || `${slot.subject}-${slot.start_time}`} className="pending-item"><div className="pending-details"><strong>{slot.subject}</strong> in Room <strong>{slot.room_number}</strong><br /><span style={{ color: 'var(--text-secondary)' }}>{slot.start_time} - {slot.end_time} | Status: <span style={{fontWeight: 600, color: `var(--status-${slot.status.toLowerCase()})`}}>{slot.status}</span></span></div><div className="pending-actions">{slot.status === 'SCHEDULED' && (<button onClick={() => onConfirm(slot.booking_id || slot.lecture_id)} className="btn btn-approve"><CheckIcon /> Confirm</button>)}</div></li>))}</ul>)}</div> );
const ScheduleGridView = ({ scheduleData, timeSlots, currentUser, onConfirm, onRequest }) => ( <div className="grid-container"><div className="grid-header"></div>{timeSlots.map(time => <div key={time} className="grid-header">{time}</div>)}{scheduleData.map((room, roomIndex) => (<React.Fragment key={room.classroom_id}><div className="room-header">{room.room_number}</div>{room.schedule.map((slot, slotIndex) => (<BookingCard key={`${room.classroom_id}-${slotIndex}`} slot={slot} currentUser={currentUser} onConfirm={onConfirm} onRequest={onRequest} style={{ animationDelay: `${(roomIndex * 7 + slotIndex) * 20}ms` }}/>))}</React.Fragment>))}</div> );

// This component now holds ALL admin tools (Manual Upload + AI)
const GeneratorAdminPanel = ({ onAction, onGenerate, onUpload, initialData, isGenerating }) => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [courseName, setCourseName] = useState('');
    const [courseCode, setCourseCode] = useState('');
    const [groupName, setGroupName] = useState('');
    const [groupSem, setGroupSem] = useState('');
    const [groupSec, setGroupSec] = useState('');
    const [assignTeacherId, setAssignTeacherId] = useState('');
    const [assignCourseId, setAssignCourseId] = useState('');

    const { courses = [], studentGroups = [], teachers = [] } = initialData;

    const handleFileChange = (event) => setFile(event.target.files[0]);
    const handleUpload = () => { if (file) { setUploading(true); onUpload(file).finally(() => setUploading(false)); } };

    return (
        <div className="hod-dashboard">
            <h2>Timetable Management</h2>
            
            {/* Manual Timetable Upload */}
            <div className="pending-item">
                <div className="pending-details"><strong>Upload Master Timetable (Manual)</strong><br /><span style={{ color: 'var(--text-secondary)' }}>This will override the current schedule. Upload a .csv file.</span></div>
                <div className="pending-actions" style={{alignItems: 'center'}}><input type="file" accept=".csv" onChange={handleFileChange} /><button onClick={handleUpload} className="btn" disabled={!file || uploading}><UploadIcon /> {uploading ? 'Uploading...' : 'Upload'}</button></div>
            </div>

            <h3 style={{marginTop: '2rem'}}>AI Timetable Generator Setup</h3>
            <p style={{color: 'var(--text-secondary)', marginTop: '-1rem', marginBottom: '2rem'}}>
                Manage the "ingredients" for the AI to generate a new timetable.
            </p>
            
            <form className="pending-item" onSubmit={(e) => { e.preventDefault(); onAction('create_course', { subject_name: courseName, course_code: courseCode }); e.target.reset(); }}>
                <div className="pending-details" style={{minWidth: '150px'}}><strong>Create Course</strong></div>
                <input type="text" className="login-form" style={{flex: 1, marginRight: '1rem', marginBottom: 0}} placeholder="Course Name (e.g., Data Structures)" onChange={(e) => setCourseName(e.target.value)} required />
                <input type="text" className="login-form" style={{flex: 0.5, marginRight: '1rem', marginBottom: 0}} placeholder="Code (e.g., CSE202)" onChange={(e) => setCourseCode(e.target.value)} required />
                <button type="submit" className="btn" style={{padding: '10px 15px', background: 'var(--accent-primary)'}}><PlusIcon /> Add</button>
            </form>

            <form className="pending-item" onSubmit={(e) => { e.preventDefault(); onAction('create_group', { name: groupName, semester: parseInt(groupSem), section: groupSec }); e.target.reset(); }}>
                <div className="pending-details" style={{minWidth: '150px'}}><strong>Create Group</strong></div>
                <input type="text" className="login-form" style={{flex: 1, marginRight: '1rem', marginBottom: 0}} placeholder="Group Name (e.g., B.Tech CSE 3A)" onChange={(e) => setGroupName(e.target.value)} required />
                <input type="number" className="login-form" style={{flex: 0.5, marginRight: '1rem', marginBottom: 0}} placeholder="Sem" onChange={(e) => setGroupSem(e.target.value)} required />
                <input type="text" className="login-form" style={{flex: 0.5, marginRight: '1rem', marginBottom: 0}} placeholder="Sec" onChange={(e) => setGroupSec(e.target.value)} required />
                <button type="submit" className="btn" style={{padding: '10px 15px', background: 'var(--accent-primary)'}}><PlusIcon /> Add</button>
            </form>

            <form className="pending-item" onSubmit={(e) => { e.preventDefault(); onAction('assign_teacher', { teacher_id: parseInt(assignTeacherId), course_id: parseInt(assignCourseId) }); e.target.reset(); setAssignTeacherId(''); setAssignCourseId(''); }}>
                <div className="pending-details" style={{minWidth: '150px'}}><strong>Assign Teacher</strong></div>
                <select className="login-form" style={{flex: 1, marginRight: '1rem', marginBottom: 0}} value={assignTeacherId} onChange={(e) => setAssignTeacherId(e.target.value)} required>
                    <option value="">-- Select Teacher --</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <select className="login-form" style={{flex: 1, marginRight: '1rem', marginBottom: 0}} value={assignCourseId} onChange={(e) => setAssignCourseId(e.target.value)} required>
                    <option value="">-- Select Course --</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.subject_name}</option>)}
                </select>
                <button type="submit" className="btn btn-approve" style={{padding: '10px 15px'}}>Assign</button>
            </form>

            {/* --- Generate Button --- */}
            <div className="pending-item" style={{borderTop: '1px solid var(--border-color)', marginTop: '1rem'}}>
                 <div className="pending-details">
                    <strong>Run AI Generator</strong><br />
                    <span style={{ color: 'var(--text-secondary)' }}>This will create a new Master Timetable. (This may take a few minutes)</span>
                </div>
                 <button onClick={onGenerate} className="btn btn-generate" disabled={isGenerating}>
                    <ZapIcon /> {isGenerating ? 'Generating...' : 'Generate Timetable'}
                </button>
            </div>
        </div>
    );
};


// --- MAIN APP COMPONENT ---
function App() {
    const [token, setToken] = useState(localStorage.getItem('authToken'));
    const [currentUser, setCurrentUser] = useState(null);
    const [scheduleData, setScheduleData] = useState([]);
    const [mySchedule, setMySchedule] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [loginError, setLoginError] = useState('');
    const [currentDate, setCurrentDate] = useState('');
    const [toasts, setToasts] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false); // NEW: For AI Generator confirm
    const [currentSlot, setCurrentSlot] = useState(null);
    const [currentView, setCurrentView] = useState('grid');
    const [courses, setCourses] = useState([]);
    const [studentGroups, setStudentGroups] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [isGenerating, setIsGenerating] = useState(false); // AI Generation state

    const timeSlots = ["9:30-10:30", "10:30-11:30", "11:30-12:30", "13:30-14:30", "14:30-15:30", "15:30-16:30"];
    
    const addToast = useCallback((message, type = 'info') => { const id = Date.now() + Math.random(); setToasts(prev => [...prev, { id, message, type }]); }, []);
    const dismissToast = useCallback((id) => { setToasts(prev => prev.filter(t => t.id !== id)); }, []);
    const handleLoginSuccess = (newToken) => { localStorage.setItem('authToken', newToken); setToken(newToken); setLoginError(''); addToast('Login Successful!', 'success'); };
    const handleLogout = () => { localStorage.removeItem('authToken'); setToken(null); setCurrentUser(null); };

    const fetchAllData = useCallback(async (authAxios) => {
        try {
            setError(null);
            const [userRes, scheduleRes, myScheduleRes] = await Promise.all([
                authAxios.get('/users/me'),
                authAxios.get('/api/v1/schedule'),
                authAxios.get('/api/v1/my-schedule')
            ]);
            setCurrentUser(userRes.data);
            setScheduleData(scheduleRes.data);
            setMySchedule(myScheduleRes.data);
            setCurrentDate(new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
            
            if (userRes.data.role === 'HOD') {
                const [pendingRes, coursesRes, groupsRes, teachersRes] = await Promise.all([
                    authAxios.get('/api/v1/admin/pending-requests'),
                    authAxios.get('/api/v1/admin/courses'),
                    authAxios.get('/api/v1/admin/student-groups'),
                    authAxios.get('/api/v1/admin/teachers')
                ]);
                setPendingRequests(pendingRes.data);
                setCourses(coursesRes.data);
                setStudentGroups(groupsRes.data);
                setTeachers(teachersRes.data);
            }
        } catch (err) { 
            console.error("Failed to fetch data:", err);
            setError('Your session has expired or is invalid.'); 
            handleLogout(); 
        }
    }, []);

    useEffect(() => {
        if (!token) { setLoading(false); return; }
        const authAxios = axios.create({ baseURL: API_URL, headers: { Authorization: `Bearer ${token}` } });
        const initialLoad = async () => { setLoading(true); await fetchAllData(authAxios); setLoading(false); };
        initialLoad();
        
        const ws = new WebSocket(WS_URL);
        ws.onopen = () => console.log("WebSocket Connected");
        ws.onmessage = (e) => { 
            if (e.data === "schedule_update") { 
                addToast('Schedule has been updated!', 'info'); 
                fetchAllData(authAxios); 
            }
            if (e.data === "generator_finished") {
                addToast('AI Timetable has been generated and published!', 'success');
                setIsGenerating(false);
                fetchAllData(authAxios);
            }
        };
        ws.onerror = (e) => console.error("WebSocket Error:", e);
        ws.onclose = () => console.log("WebSocket Disconnected");
        return () => ws.close();
    }, [token, fetchAllData, addToast]);

    const handleAction = async (action, successMessage) => {
        const authAxios = axios.create({ baseURL: API_URL, headers: { Authorization: `Bearer ${token}` } });
        try {
            await action(authAxios);
            if (successMessage) addToast(successMessage, 'success');
            await fetchAllData(authAxios); 
        } catch (err) {
            const errorMsg = err.response?.data?.detail || "An unexpected error occurred.";
            addToast(`Action Failed: ${errorMsg}`, 'error');
            throw err; 
        }
    };
    
    const handleBackgroundAction = async (action, startMessage) => {
         const authAxios = axios.create({ baseURL: API_URL, headers: { Authorization: `Bearer ${token}` } });
         try {
             addToast(startMessage, 'info');
             await action(authAxios);
             // Success toast is handled by WebSocket "generator_finished"
         } catch (err) {
             const errorMsg = err.response?.data?.detail || "An unexpected error occurred.";
             addToast(`Action Failed: ${errorMsg}`, 'error');
             setIsGenerating(false); // Stop loading on failure
         }
    };

    // --- Action Handlers ---
    const handleOpenRequestModal = (slot) => { setCurrentSlot(slot); setIsModalOpen(true); };
    const handleModalSubmit = (subject) => { if (subject && subject.trim() && currentSlot) { handleAction((ax) => ax.post('/api/v1/bookings/request', { classroom_id: currentSlot.classroom_id, booking_date: currentSlot.booking_date, start_time: currentSlot.start_time, end_time: currentSlot.end_time, subject_name: subject }), 'Booking requested successfully!'); } setIsModalOpen(false); setCurrentSlot(null); };
    const handleConfirm = (bookingId) => handleAction((ax) => ax.post(`/api/v1/bookings/${bookingId}/confirm`), 'Booking confirmed!');
    const handleApprove = (bookingId) => handleAction((ax) => ax.post(`/api/v1/admin/bookings/${bookingId}/approve`), 'Booking approved!');
    const handleReject = (bookingId) => handleAction((ax) => ax.post(`/api/v1/admin/bookings/${bookingId}/reject`), 'Booking rejected.');
    const handleTimetableUpload = (file) => { 
        const formData = new FormData(); 
        formData.append('file', file); 
        return handleAction(ax => ax.post('/api/v1/admin/upload-timetable', formData, { 
            headers: { 'Content-Type': 'multipart/form-data' } 
        }), 'Timetable uploaded successfully!'); 
    };
    
    const handleGeneratorAction = (type, data) => {
        switch (type) {
            case 'create_course':
                handleAction(ax => ax.post('/api/v1/admin/courses', data), 'Course created!');
                break;
            case 'create_group':
                handleAction(ax => ax.post('/api/v1/admin/student-groups', data), 'Student group created!');
                break;
            case 'assign_teacher':
                handleAction(ax => ax.post('/api/v1/admin/qualifications', data), 'Teacher assigned!');
                break;
            default:
                console.error("Unknown action type");
        }
    };
    
    // --- AI Generator Start Function ---
    const handleRunGenerator = () => {
        setIsConfirmModalOpen(true); // REPLACED window.confirm
    };
    
    // --- NEW: Handle Confirm Generation ---
    const handleConfirmGeneration = () => {
        setIsConfirmModalOpen(false);
        setIsGenerating(true);
        handleBackgroundAction(ax => ax.post('/api/v1/admin/generator/start'), 'AI Timetable generation started...');
    };

    // --- Render Logic ---
    if (!token) { return <><GlobalStyles /><LoginScreen onLoginSuccess={handleLoginSuccess} onLoginError={setLoginError} loginError={loginError} /></>; }
    if (loading) { return <><GlobalStyles /><div className="fullscreen-status"><div className="spinner"></div><p>Loading Schedule...</p></div></>; }
    if (error) { return (<><GlobalStyles /><div className="fullscreen-status"><div className="error-message">{error}</div><button onClick={handleLogout} className="btn" style={{marginTop: '1rem'}}>Return to Login</button></div></>); }
    
    return (
        <>
            <GlobalStyles />
            {/* Toast Notifications */}
            <div className="toast-container">{toasts.map(toast => (<Toast key={toast.id} {...toast} onDismiss={() => dismissToast(toast.id)} />))}</div>
            
            {/* Request Booking Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>{(onClose) => { const [subject, setSubject] = useState(''); const handleSubmit = (e) => { e.preventDefault(); handleModalSubmit(subject); }; return (<form onSubmit={handleSubmit}><h2>Request Booking</h2><p>Enter the subject name for the time slot in room <strong>{currentSlot?.room_number}</strong>.</p><input type="text" className="login-form" style={{width: 'calc(100% - 30px)'}} placeholder="e.g., Extra Python Class" value={subject} onChange={(e) => setSubject(e.target.value)} autoFocus required /><div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn" style={{background: 'var(--accent-primary)'}}>Request</button></div></form>); }}</Modal>
            
            {/* NEW: Confirm AI Generation Modal */}
            <Modal isOpen={isConfirmModalOpen} onClose={() => setIsConfirmModalOpen(false)}>
                {(onClose) => (
                    <>
                        <h2>Confirm AI Timetable Generation</h2>
                        <p>Are you sure? This will delete the current master timetable and generate a new one. This process may take a few minutes and cannot be undone.</p>
                        <div className="modal-actions">
                            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
                            <button type="button" className="btn btn-reject" onClick={handleConfirmGeneration}>
                                <ZapIcon /> Yes, Generate
                            </button>
                        </div>
                    </>
                )}
            </Modal>
            
            <div className="container">
                <header className="app-header">
                    <h1>Classroom Dashboard</h1>
                    <div className="user-info">
                        <button onClick={() => setCurrentView('grid')} className={`btn ${currentView === 'grid' ? 'btn-primary' : 'btn-secondary'}`} style={{padding: '8px 12px'}}><GridIcon /> <span>Grid</span></button>
                        <button onClick={() => setCurrentView('list')} className={`btn ${currentView === 'list' ? 'btn-primary' : 'btn-secondary'}`} style={{padding: '8px 12px'}}><ListIcon /> <span>My Schedule</span></button>
                        {currentUser?.role === 'HOD' && ( <button onClick={() => setCurrentView('generator')} className={`btn ${currentView === 'generator' ? 'btn-primary' : 'btn-secondary'}`} style={{padding: '8px 12px'}}><SettingsIcon /> <span>AI Setup</span></button> )}
                        {currentUser && (<div className="user-badge"><UserIcon /><span>{currentUser.name} ({currentUser.role})</span></div>)}
                        <button onClick={handleLogout} className="btn btn-logout"><LogOutIcon />Logout</button>
                    </div>
                </header>
                
                <h2 className="sub-header">{currentDate}</h2>
                
                {/* --- CORRECTED VIEW LOGIC --- */}
                
                {/* VIEW 1: GRID (with HOD dashboard if HOD) */}
                {currentView === 'grid' && (
                    <>
                        {currentUser?.role === 'HOD' && (
                            <HodDashboard 
                                requests={pendingRequests} 
                                onApprove={handleApprove} 
                                onReject={handleReject} 
                            />
                        )}
                        <ScheduleGridView 
                            scheduleData={scheduleData} 
                            timeSlots={timeSlots}
                            currentUser={currentUser} 
                            onConfirm={handleConfirm} 
                            onRequest={handleOpenRequestModal} 
                        />
                    </>
                )}

                {/* VIEW 2: MY SCHEDULE */}
                {currentView === 'list' && (
                    <MyScheduleView 
                        schedule={mySchedule} 
                        onConfirm={handleConfirm} 
                    />
                )}

                {/* VIEW 3: AI GENERATOR / ADMIN PANEL */}
                {currentView === 'generator' && currentUser?.role === 'HOD' && (
                    <GeneratorAdminPanel 
                        onUpload={handleTimetableUpload}
                        onAction={handleGeneratorAction}
                        onGenerate={handleRunGenerator}
                        initialData={{ courses, studentGroups, teachers }}
                        isGenerating={isGenerating}
                    />
                )}
            </div>
        </>
    );
}

export default App;