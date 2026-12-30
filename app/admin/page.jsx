import Login from '@/components/admin/Login';
import Panel from '@/components/admin/Panel';
import { setupProblem, signedIn } from '@/lib/auth';
import './admin.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cabinet admin', robots: { index: false, follow: false } };

export default async function Admin() {
  const problem = setupProblem();
  if (problem) {
    return (
      <main className="gate">
        <div>
          <h1>Not set up yet</h1>
          <p>{problem}</p>
          <a className="txt" href="/">
            Back to the site
          </a>
        </div>
      </main>
    );
  }
  return (await signedIn()) ? <Panel /> : <Login />;
}
