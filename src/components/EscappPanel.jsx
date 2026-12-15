import React from 'react';
import { schema } from '../lib/schema.js';
import { escappSolutions } from '../lib/escappSolutions.js';

/**
 * Escapp grades answers on its server, against solutions a teacher enters in
 * Escapp's own authoring UI. Several of those solutions depend on this room's
 * content, so they are computed here and shown ready to copy.
 *
 * The endpoint, locale and puzzle ids are NOT shown: Escapp injects
 * window.ESCAPP_APP_SETTINGS when it serves the app, and the app declares its
 * own fixed linkedPuzzleIds.
 */
export default function EscappPanel({ project }) {
  const spec = schema.escappPuzzles;
  if (!spec) return null;

  const rows = escappSolutions(project);

  return (
    <div className="escapp-panel">
      <p className="note">
        There's nothing to set up here: on Escapp, Escapp runs the timer, keeps track of each
        team's progress and checks their answers. The export button makes a{' '}
        <strong>complete escape room</strong> for Escapp. In Escapp, go to{' '}
        <em>Escape rooms &rarr; Import</em> and choose the file. It arrives as a draft with its
        puzzles, their answers and their hints already filled in.
      </p>
      <p className="note">
        Licence: <strong>{schema.deploymentConfig?.fixed?.['escapp.license'] ?? 'CC BY-NC-SA'}</strong>{' '}
        — the same for all the project's rooms, and added to the export for you. Subject area,
        level and topics are filled in below; change them if you like.
      </p>
      <p className="note">
        The answers below are worked out from your content and go into the import file
        automatically, so there is nothing to copy. If you edit the room, export it again so
        Escapp gets the new answers.
      </p>

      <table className="escapp-table">
        <thead>
          <tr><th>#</th><th>Puzzle</th><th>Answer</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="escapp-id">{r.id}</td>
              <td>
                {r.title}
                <p className="help">{r.format}</p>
              </td>
              <td>
                {r.value
                  ? <code className="escapp-solution">{r.value}</code>
                  : <span className="tag tag-missing">can't work it out yet</span>}
                {r.warning && <p className="help warn">{r.warning}</p>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
