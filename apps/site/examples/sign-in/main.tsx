// Sign in, then four steps of setup: a shared inbox, an agent, what it may do, and a review.
// Nothing signs in or connects; every value stays on the page.
import 'fonts';
import '@sprungui/tokens/tokens.css';
import '@sprungui/react/styles.css';
import './app.css';
import { StrictMode, useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ApprovalPrompt,
  Button,
  Card,
  Checkbox,
  Choicebox,
  Description,
  Field,
  Input,
  RiskLabel,
  Slider,
  Steps,
  ThemeSwitcher,
  Toaster,
  toast,
  type StepItem,
} from '@sprungui/react';
import { SampleNote } from '../SampleNote';
import { savedTheme } from '../theme';

const glyph = (...d: string[]) => (
  <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p) => (
      <path key={p} d={p} />
    ))}
  </svg>
);
const icons = {
  building: glyph('M3.5 13.5V3.5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v10M2 13.5h12M6.5 5.5h.01M9.5 5.5h.01M6.5 8.5h.01M9.5 8.5h.01M7 13.5v-2h2v2'),
  key: glyph('M7.3 8.7L13 3M11 5l1.5 1.5M9.5 6.5L11 8', 'M5.5 13a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'),
};
const sample = 'This is a sample: nothing signs in.';

const inboxes = [
  { value: 'hello@acme.example', title: 'hello@acme.example', description: 'Questions from customers. About 60 messages a day.' },
  { value: 'orders@acme.example', title: 'orders@acme.example', description: 'New addresses, late parcels and returns.' },
  { value: 'press@acme.example', title: 'press@acme.example', description: 'Journalists and partners. A few messages a week.' },
];
const agents = [
  { value: 'Reply Writer', title: 'Reply Writer', description: 'Answers what your help pages already answer.' },
  { value: 'Mail Sorter', title: 'Mail Sorter', description: 'Labels every message and passes it to the right person.' },
  { value: 'Meeting Planner', title: 'Meeting Planner', description: 'Finds a time that suits everyone and sends the invitation.' },
];
const permissions = [
  { value: 'read', title: <span className="ex-perm">Read messages <RiskLabel level="low" /></span>, description: 'The inbox and your help pages. Nothing leaves them.' },
  { value: 'draft', title: <span className="ex-perm">Write drafts <RiskLabel level="low" /></span>, description: 'They wait in the inbox until somebody sends them.' },
  { value: 'send', title: <span className="ex-perm">Send replies <RiskLabel level="medium" /></span>, description: 'Only to people who wrote to you first.' },
  { value: 'delete', title: <span className="ex-perm">Delete messages <RiskLabel level="high" /></span>, description: 'High risk: it always asks, every time. This cannot be allowed here.', disabled: true },
];
const names: Record<string, string> = { read: 'Read messages', draft: 'Write drafts', send: 'Send replies' };
const titles = ['Connect an inbox', 'Choose an agent', 'Set permissions', 'Review and start'];

const read = () => window.location.hash.slice(1) || 'sign-in';

function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false);
  const emailError = !email ? 'Enter your work email.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'That does not look like an email address.' : undefined;
  const passwordError = password ? undefined : 'Enter your password.';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (emailError || passwordError) return;
    window.location.hash = 'setup';
  };
  const elsewhere = (how: string) => {
    toast({ title: `${how}. ${sample}` });
    window.location.hash = 'setup';
  };
  return (
    <div className="ex-split">
      <section className="ex-pitch" aria-labelledby="pitch-h">
        <span className="ex-brand">Acme</span>
        <div className="ex-pitch__body">
          <h2 id="pitch-h">Agents that ask before they act.</h2>
          <p>Every reply, refund and new address waits for a person. You decide once, or every time. Try it:</p>
          <ApprovalPrompt
            agentName="Mail Sorter"
            action="Change the address"
            target="order 2071"
            risk="medium"
            reason="Maya wants the parcel at a new address, and it has not left yet."
            autoFocus={false}
            shortcuts={false}
            onAllow={() => toast({ title: 'Allowed once. That is the whole idea.' })}
            onDeny={() => toast({ title: 'Denied. The agent stops and explains.' })}
          />
        </div>
        <span className="ex-muted ex-small">© 2026 Acme, a made-up company</span>
      </section>
      <main className="ex-form-side">
        <SampleNote source="sign-in/main.tsx" />
        <form className="ex-form" onSubmit={submit} noValidate>
          <div>
            <h1>Sign in to Acme</h1>
            <p className="ex-muted">Welcome back. Use your work account.</p>
          </div>
          <Button type="button" onClick={() => elsewhere('Continue with a passkey')}>
            {icons.key}Continue with a passkey
          </Button>
          <Button type="button" onClick={() => elsewhere('Single sign-on')}>
            {icons.building}Continue with SSO
          </Button>
          <p className="ex-or">or with email</p>
          <Field label="Work email" error={tried ? emailError : undefined}>
            <Input type="email" autoComplete="email" placeholder="you@acme.example" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" error={tried ? passwordError : undefined}>
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <div className="ex-row">
            <Checkbox label="Keep me signed in" defaultChecked />
            <a href="#sign-in" onClick={() => toast({ title: `Password reset. ${sample}` })}>
              Forgot password?
            </a>
          </div>
          <Button type="submit" variant="primary">
            Sign in
          </Button>
          <p className="ex-center">
            New to Acme? <a href="#setup">Create an account</a>
          </p>
        </form>
      </main>
    </div>
  );
}

function Setup() {
  const [step, setStep] = useState(0);
  const [mailbox, setMailbox] = useState('hello@acme.example');
  const [agent, setAgent] = useState('Reply Writer');
  const [allowed, setAllowed] = useState(['read', 'draft']);
  const [budget, setBudget] = useState([50_000]);
  const steps: StepItem[] = titles.map((title, i) => ({
    title,
    status: i < step ? 'done' : i === step ? 'current' : 'upcoming',
    description: i < step ? [mailbox, agent, `${allowed.length} allowed`][i] : i === step ? `Step ${i + 1} of 4` : undefined,
  }));
  return (
    <main className="ex-setup">
      <SampleNote source="sign-in/main.tsx" />
      <span className="ex-brand">Acme</span>
      <Card as="section" className="ex-wizard" aria-labelledby="step-h">
        <Steps steps={steps} label="Setup" />
        <h1 id="step-h">{['Which inbox should agents look after?', 'Which agent should start?', `What may ${agent} do without asking?`, 'Ready to start'][step]}</h1>
        {step === 0 && <Choicebox legend="Inbox" options={inboxes} value={mailbox} onValueChange={setMailbox} />}
        {step === 1 && <Choicebox legend="Agent" options={agents} value={agent} onValueChange={setAgent} />}
        {step === 2 && (
          <>
            <Choicebox type="checkbox" legend="Allowed without asking. Anything unticked, it asks you first." options={permissions} value={allowed} onValueChange={setAllowed} />
            <Slider label="Token budget per run" min={10_000} max={200_000} step={10_000} value={budget} onValueChange={setBudget} formatValue={(v) => `${v / 1000}K tokens`} />
          </>
        )}
        {step === 3 && (
          <Description
            items={[
              { term: 'Inbox', details: mailbox },
              { term: 'Agent', details: agent },
              { term: 'Allowed without asking', details: allowed.length ? allowed.map((v) => names[v]).join(', ') : 'Nothing: it asks every time' },
              { term: 'Budget per run', details: `${budget[0]! / 1000}K tokens` },
            ]}
          />
        )}
        <div className="ex-wizard__actions">
          {step > 0 && <Button onClick={() => setStep(step - 1)}>Back</Button>}
          <span className="ex-space" />
          {step < 3 ? (
            <Button variant="primary" onClick={() => setStep(step + 1)}>
              Continue
            </Button>
          ) : (
            <Button variant="primary" onClick={() => (window.location.href = '../operations/#run/r41')}>
              Start the first run
            </Button>
          )}
        </div>
      </Card>
      <p className="ex-muted ex-small">
        You can change all of this later. <a href="#sign-in">Back to sign in</a>
      </p>
    </main>
  );
}

function App() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onHash = () => setRoute(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    document.title = `${route === 'setup' ? 'Set up Acme' : 'Sign in'} · Sprung UI examples`;
  }, [route]);
  return (
    <>
      <aside className="ex-theme" aria-label="Theme">
        <ThemeSwitcher defaultValue={savedTheme} />
      </aside>
      {route === 'setup' ? <Setup /> : <SignIn />}
      <Toaster />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
