import React from 'react';

/**
 * The results of Validate. Errors stop an export; warnings are worth a look.
 * Each item that points at a page and entry is a button that opens it there.
 */
export default function ValidationPanel({ issues, onClose, onExportAnyway, onJump }) {
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  return (
    <aside className="validation">
      <header>
        <strong>
          {errors.length} to fix · {warnings.length} to check
        </strong>
        <button onClick={onClose}>close</button>
      </header>
      {!issues.length && <p className="ok">No problems found. The room is ready to export.</p>}
      {issues.length > 0 && (
        <p className="help">
          "To fix" stops the export; "to check" won't. Click an item to go to it.
        </p>
      )}
      {onExportAnyway && (
        <div className="blocked-export">
          <p>
            Export stopped because of the problems below. Some of them are in the original
            room as it was published, so they may not be yours to fix. You can export it as it is.
          </p>
          <button className="primary" onClick={onExportAnyway}>Export anyway</button>
        </div>
      )}
      <ul>
        {[...errors, ...warnings].map((i, n) => (
          <li key={n} className={i.severity}>
            {i.target && onJump ? (
              <button className="issue-link" onClick={() => onJump(i.target)}>
                <span className="where">{i.where}</span>
                {i.message}
              </button>
            ) : (
              <>
                <span className="where">{i.where}</span>
                {i.message}
              </>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}
