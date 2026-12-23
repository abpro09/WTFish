import { useState } from 'react';
import { snapshot, restore, validate } from '../lib/backup';
import { download } from './Diagnosis';
export function Backup() {
  const [message, say] = useState(''),
    [raw, set] = useState('');
  return (
    <details className="evidence">
      <summary>Back up or restore this browser</summary>
      <p>
        Includes private notes, drawings, preferences, saved questions, results and unfinished sessions.
        Keep the file private. The timer continues on a saved test. Different local data blocks import.
      </p>
      <button
        onClick={() => {
          try {
            download('WTFish-private-backup.json', snapshot(localStorage));
          } catch {
            say('Browser storage unavailable.');
          }
        }}
      >
        Download full backup
      </button>
      <label>
        {' '}
        Import progress{' '}
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.currentTarget.files?.[0];
            set('');
            if (!file) return;
            try {
              if (file.size > 25000000) throw Error();
              const text = await file.text(),
                data = validate(text);
              say(
                Object.keys(data).length + ' storage entries validated. Restore only your own backup.',
              );
              set(text);
            } catch {
              say('Invalid backup. No changes made.');
            }
          }}
        />
      </label>
      {raw && (
        <button
          onClick={() => {
            try {
              restore(localStorage, raw);
              location.reload();
            } catch (e) {
              say(String(e));
            }
          }}
        >
          Restore and reload
        </button>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
