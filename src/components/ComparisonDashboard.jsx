import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { CURRICULUM, USERS } from '../data/curriculum';
import './ComparisonDashboard.css';

function computeStreak(activeDates = []) {
    const sorted = [...activeDates].sort().reverse();
    const today = new Date().toISOString().split('T')[0];
    if (!sorted[0] || sorted[0] !== today) return 0;
    let streak = 1;
    for (let i = 1; i < sorted.length; i++) {
        const diff = (new Date(sorted[i - 1]) - new Date(sorted[i])) / 86400000;
        if (diff === 1) streak++;
        else break;
    }
    return streak;
}

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="custom-tooltip">
            <p className="ct-label">{label}</p>
            {payload.map(p => (
                <p key={p.name} style={{ color: p.color }} className="ct-val">
                    {p.name}: <strong>{p.value}</strong>
                </p>
            ))}
        </div>
    );
};

export default function ComparisonDashboard({ userData }) {
    const a = userData.userA;
    const b = userData.userB;

    if (!a || !b) return <div className="loading-state"><div className="spinner" /><p>Loading dashboard…</p></div>;

    const totalItems = CURRICULUM.reduce((s, sec) => s + sec.items.length, 0);

    const statsA = { done: Object.keys(a.completedItems || {}).length, streak: computeStreak(a.activeDates) };
    const statsB = { done: Object.keys(b.completedItems || {}).length, streak: computeStreak(b.activeDates) };

    const gap = Math.abs(statsA.done - statsB.done);
    const aAhead = statsA.done >= statsB.done;
    const gapText = gap === 0
        ? '🤝 Both users are neck and neck!'
        : `🏆 ${aAhead ? USERS.userA.name : USERS.userB.name} is ${gap} lecture${gap > 1 ? 's' : ''} ahead`;

    const barData = [
        { metric: 'Completed', [USERS.userA.name]: statsA.done, [USERS.userB.name]: statsB.done },
        { metric: 'Streak (days)', [USERS.userA.name]: statsA.streak, [USERS.userB.name]: statsB.streak },
        { metric: 'Remaining', [USERS.userA.name]: totalItems - statsA.done, [USERS.userB.name]: totalItems - statsB.done },
    ];

    const pctA = Math.round((statsA.done / totalItems) * 100);
    const pctB = Math.round((statsB.done / totalItems) * 100);

    return (
        <div className="cd-wrap">
            {/* Gap Banner */}
            <div className="cd-gap-banner">{gapText}</div>

            {/* User Cards */}
            <div className="cd-user-cards">
                {[
                    { user: USERS.userA, stats: statsA, pct: pctA },
                    { user: USERS.userB, stats: statsB, pct: pctB },
                ].map(({ user, stats, pct }) => (
                    <div key={user.id} className="cd-user-card" style={{ '--uc': user.color, '--udim': user.dimColor }}>
                        <div className="cdc-header">
                            <span className="cdc-avatar">{user.avatar}</span>
                            <span className="cdc-name">{user.name}</span>
                        </div>
                        <div className="cdc-stats">
                            <div className="cdc-stat">
                                <span className="cds-val" style={{ color: user.color }}>{stats.done}</span>
                                <span className="cds-lbl">Completed</span>
                            </div>
                            <div className="cdc-stat">
                                <span className="cds-val" style={{ color: '#f59e0b' }}>{stats.streak}🔥</span>
                                <span className="cds-lbl">Streak</span>
                            </div>
                            <div className="cdc-stat">
                                <span className="cds-val" style={{ color: user.color }}>{pct}%</span>
                                <span className="cds-lbl">Progress</span>
                            </div>
                        </div>
                        <div className="cdc-bar-track">
                            <div className="cdc-bar-fill" style={{ width: `${pct}%`, background: user.color }} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Bar Chart */}
            <div className="cd-chart-card">
                <h3 className="cd-chart-title">📊 Head-to-Head Comparison</h3>
                <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={barData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a45" />
                        <XAxis dataKey="metric" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 13 }} />
                        <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 12 }} allowDecimals={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 13 }} />
                        <Bar dataKey={USERS.userA.name} fill={USERS.userA.color} radius={[6, 6, 0, 0]} />
                        <Bar dataKey={USERS.userB.name} fill={USERS.userB.color} radius={[6, 6, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            {/* Section-level breakdown */}
            <div className="cd-section-breakdown">
                <h3 className="cd-sec-title">Section Breakdown</h3>
                {CURRICULUM.map(section => {
                    const aDone = section.items.filter(i => (a.completedItems || {})[i.id]).length;
                    const bDone = section.items.filter(i => (b.completedItems || {})[i.id]).length;
                    const total = section.items.length;
                    return (
                        <div key={section.id} className="cd-sec-row">
                            <p className="cd-sec-name">{section.title}</p>
                            <div className="cd-sec-bars">
                                <div className="cd-sec-bar-wrap">
                                    <span>{USERS.userA.avatar}</span>
                                    <div className="cd-mini-track">
                                        <div className="cd-mini-fill" style={{ width: `${(aDone / total) * 100}%`, background: USERS.userA.color }} />
                                    </div>
                                    <span className="cd-mini-lbl">{aDone}/{total}</span>
                                </div>
                                <div className="cd-sec-bar-wrap">
                                    <span>{USERS.userB.avatar}</span>
                                    <div className="cd-mini-track">
                                        <div className="cd-mini-fill" style={{ width: `${(bDone / total) * 100}%`, background: USERS.userB.color }} />
                                    </div>
                                    <span className="cd-mini-lbl">{bDone}/{total}</span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
