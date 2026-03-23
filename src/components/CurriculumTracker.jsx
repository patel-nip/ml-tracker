import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { CURRICULUM, USERS } from '../data/curriculum';
import './CurriculumTracker.css';

export default function CurriculumTracker({ activeUser, userData }) {
    const [expanded, setExpanded] = useState(
        CURRICULUM.reduce((acc, s) => ({ ...acc, [s.id]: true }), {})
    );

    if (!userData) return <div className="loading-state"><div className="spinner" /><p>Loading…</p></div>;

    const { completedItems = {}, activeDates = [] } = userData;
    const user = USERS[activeUser];
    const totalAll = CURRICULUM.reduce((a, s) => a + s.items.length, 0);
    const doneCount = Object.keys(completedItems).length;
    const pct = Math.round((doneCount / totalAll) * 100);
    const circumference = 2 * Math.PI * 26;

    const handleCheck = async (itemId, checked) => {
        const ref = doc(db, 'users', activeUser);
        const today = new Date().toISOString().split('T')[0];
        const updated = { ...completedItems };
        const dates = [...activeDates];

        if (checked) {
            updated[itemId] = new Date().toISOString();
            if (!dates.includes(today)) dates.push(today);
        } else {
            delete updated[itemId];
            const stillToday = Object.values(updated).some(ts => ts.startsWith(today));
            if (!stillToday) {
                const i = dates.indexOf(today);
                if (i > -1) dates.splice(i, 1);
            }
        }
        await updateDoc(ref, { completedItems: updated, activeDates: dates });
    };

    return (
        <div className="ct-wrap">
            {/* Header card */}
            <div className="ct-header-card" style={{ '--uc': user.color, '--udim': user.dimColor }}>
                <div className="ct-header-info">
                    <h2 className="ct-title">
                        <span className="ct-avatar">{user.avatar}</span>
                        {user.name}'s Curriculum
                    </h2>
                    <p className="ct-stat">{doneCount} / {totalAll} lectures completed</p>
                    <div className="ct-bar-track">
                        <div className="ct-bar-fill" style={{ width: `${pct}%`, background: user.color }} />
                    </div>
                </div>
                <div className="ct-ring-wrap">
                    <svg viewBox="0 0 64 64" className="ct-ring">
                        <circle cx="32" cy="32" r="26" className="ring-bg" />
                        <circle
                            cx="32" cy="32" r="26"
                            className="ring-prog"
                            style={{
                                strokeDasharray: circumference,
                                strokeDashoffset: circumference * (1 - pct / 100),
                                stroke: user.color,
                            }}
                        />
                    </svg>
                    <span className="ring-pct">{pct}%</span>
                </div>
            </div>

            {/* Accordion */}
            <div className="accordion">
                {CURRICULUM.map(section => {
                    const allDone = section.items.every(i => completedItems[i.id]);
                    const doneCnt = section.items.filter(i => completedItems[i.id]).length;
                    const isOpen = expanded[section.id];

                    return (
                        <div key={section.id} className={`acc-section ${allDone ? 'section-complete' : ''}`}>
                            <button className="acc-header" onClick={() =>
                                setExpanded(p => ({ ...p, [section.id]: !p[section.id] }))
                            }>
                                <div className="acc-left">
                                    <span className="sec-icon">{allDone ? '✅' : '⭕'}</span>
                                    <span className={`sec-title ${allDone ? 'strikethrough' : ''}`}>{section.title}</span>
                                </div>
                                <div className="acc-right">
                                    <span className="sec-badge">{doneCnt}/{section.items.length}</span>
                                    <span className={`chevron ${isOpen ? 'open' : ''}`}>›</span>
                                </div>
                            </button>

                            <div className={`acc-body ${isOpen ? 'open' : ''}`}>
                                {section.items.map(item => {
                                    const done = !!completedItems[item.id];
                                    return (
                                        <label key={item.id} className={`ci-row ${done ? 'ci-done' : ''}`}
                                            style={{ '--uc': user.color, '--udim': user.dimColor }}>
                                            <input
                                                type="checkbox"
                                                className="ci-checkbox"
                                                checked={done}
                                                onChange={e => handleCheck(item.id, e.target.checked)}
                                            />
                                            <span className="ci-id">{item.id}</span>
                                            <span className={`ci-title ${done ? 'strikethrough' : ''}`}>{item.title}</span>
                                            <div className="ci-meta">
                                                <span className="ci-type">{item.type} · {item.duration}</span>
                                                {done && (
                                                    <span className="ci-ts">
                                                        ✓ {new Date(completedItems[item.id]).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                                    </span>
                                                )}
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
