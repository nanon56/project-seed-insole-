import React, { useEffect, useRef } from 'react';
import { useStore } from './store.jsx';
import Icon from './components/Icon.jsx';
import { Toast } from './components/ui.jsx';
import Today from './screens/Today.jsx';
import Score from './screens/Score.jsx';
import Insights, { MetricDetail } from './screens/Insights.jsx';
import Activities, { ActivityDetail, Session, Done } from './screens/Activities.jsx';
import History from './screens/History.jsx';
import Insoles, { Sensors, Troubleshoot, InsoleSettings } from './screens/Device.jsx';
import Me, { Goals, Profile, Privacy, Notifications, Report, Membership, Language, Appearance, Demo } from './screens/Me.jsx';
import Onboarding, { PairScreen } from './screens/Onboarding.jsx';
import WalkingChange from './screens/Body.jsx';

const TABS = { today: Today, insights: Insights, activities: Activities, insoles: Insoles, me: Me };
const TAB_LABEL = [['today', 'Today', 'home'], ['insights', 'Insights', 'insights'], ['activities', 'Activities', 'activity'], ['insoles', 'Insoles', 'insole'], ['me', 'Me', 'me']];
const ROUTES = {
  score: Score, metric: MetricDetail, activity: ActivityDetail, session: Session, done: Done,
  history: History, change: WalkingChange, sensors: Sensors, troubleshoot: Troubleshoot, 'insole-settings': InsoleSettings, pair: PairScreen,
  goals: Goals, profile: Profile, privacy: Privacy, notifications: Notifications, report: Report,
  membership: Membership, language: Language, appearance: Appearance, demo: Demo,
};
const FULLSCREEN = new Set(['session', 'done', 'pair']);

export default function App() {
  const { state, nav, tab, t } = useStore();
  const main = useRef();
  const top = nav.stack[nav.stack.length - 1];
  const View = top ? ROUTES[top.name] : TABS[nav.tab];

  // New screen: start at the top and move focus to its heading for screen readers
  useEffect(() => {
    main.current?.scrollTo(0, 0);
    const h = main.current?.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }, [top, nav.tab, state.onboarded]);

  if (!state.onboarded) {
    return <div className="device"><main className="app" ref={main}><Onboarding /></main></div>;
  }

  return (
    <div className="device">
      <main className="app" ref={main}>
        <View {...(top?.params ?? {})} key={top ? `${top.name}-${nav.stack.length}` : nav.tab} />
      </main>
      <Toast />
      {!(top && FULLSCREEN.has(top.name)) && (
        <nav className="tabbar" aria-label={t('Main')}>
          {TAB_LABEL.map(([id, label, icon]) => (
            <button key={id} type="button" className={nav.tab === id ? 'on' : ''} aria-current={nav.tab === id ? 'page' : undefined} onClick={() => tab(id)}>
              <Icon name={icon} size={24} />{t(label)}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
