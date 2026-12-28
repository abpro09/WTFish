import { useState } from 'react';
import { snapshot, restore, validate, salvage } from '../lib/backup';
import { download } from './Diagnosis';
export function Backup() {
  const [message, say] = useState(''),
    [raw, set] = useState('');
  const [repair, offer] = useState<ReturnType<typeof salvage>>();
  function inspect(text: string) {
    try {
      const result = salvage(text);
      offer(result);
      say(
        result.rejected.length
          ? 'Some records are damaged. Keep the original file. Nothing has been restored.'
          : 'All checked entries are readable.',
      );
    } catch {
      offer(undefined);
      say('No valid records could be extracted. Keep the original file.');
    }
  }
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
            offer(undefined);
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
              if (file.size <= 25000000) inspect(await file.text());
              else say('Backup exceeds the import size limit. No changes made.');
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
      <button
        onClick={() => {
          try {
            set('');
            inspect(JSON.stringify(snapshot(localStorage)));
          } catch {
            say('Browser storage unavailable.');
          }
        }}
      >
        Check local records
      </button>
      <p role="status">{message}</p>
      {repair && repair.rejected.length > 0 && (
        <>
          <p>
            {Object.keys(repair.backup.records).length} storage entries recovered. Inspect the copy in a
            fresh browser profile. Your original preserves any items excluded here.
          </p>
          <details>
            <summary>Excluded records · {repair.rejected.length}</summary>
            <ul>
              {repair.rejected.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </details>
          <button onClick={() => download('WTFish-recovered.json', repair.backup)}>
            Download recovered copy
          </button>
        </>
      )}
    </details>
  );
}
