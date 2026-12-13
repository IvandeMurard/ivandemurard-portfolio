import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

interface ClickToLoadEmbedProps {
  /** The iframe address. Nothing is requested from it before the visitor presses the button. */
  src: string;
  /** The iframe title, also read in the button's label. */
  title: string;
  /** The service hosting the content, named on the placeholder, e.g. "Loom". */
  host: string;
  /** The visible button text, e.g. "Play the walkthrough". */
  action: string;
  /** What the embed is, named in the note under the button: "video" or "prototype". */
  noun?: string;
  /** The button's icon (Material Symbols name). */
  icon?: string;
}

/**
 * A third-party embed that loads only on request. Until the visitor presses the button, the page shows a plain
 * placeholder and sends nothing to the host, so its cookies and trackers are not set on a simple visit.
 * Fills its positioned parent (the 16:9 frames of the case pages).
 */
export const ClickToLoadEmbed = ({ src, title, host, action, noun = "video", icon = "play_circle" }: ClickToLoadEmbedProps) => {
  const [loaded, setLoaded] = useState(false);
  if (loaded) {
    return <iframe title={title} src={src} allowFullScreen className="absolute inset-0 w-full h-full" />;
  }
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center" data-embed-placeholder={host}>
      <button
        type="button"
        onClick={() => setLoaded(true)}
        aria-label={`${action}: ${title}, loads from ${host}`}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-body text-base hover:bg-primary-container transition-colors shadow-lg"
      >
        <Icon name={icon} className="text-[22px]" />
        {action}
      </button>
      <p className="font-body text-sm text-on-surface-variant max-w-md">
        The {noun} is hosted by {host}. It loads only when you press the button, and {host} may then set its own
        cookies.
      </p>
    </div>
  );
};

export default ClickToLoadEmbed;
