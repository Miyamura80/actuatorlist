import { X_MARK_PATH } from "../../../../src/public-navigation";

// The X column of a startup row: the company's account behind the bare X mark.
// The cell stays when there is no account, so the columns line up.
export function XProfileLink({ name, handle }: { name: string; handle?: string }) {
    return (
        <span className="su-x">
            {handle && (
                <a href={`https://x.com/${handle}`} rel="noopener" target="_blank" aria-label={`${name} on X`} title={`@${handle} on X`}>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                        <path d={X_MARK_PATH} />
                    </svg>
                </a>
            )}
        </span>
    );
}
