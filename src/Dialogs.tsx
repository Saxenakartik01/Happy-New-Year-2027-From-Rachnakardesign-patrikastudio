import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BrandSignature } from './Artwork';
import GreetingCard from './GreetingCard';
import { greetingLink, type Wish } from './wishes';

type DialogProps = {
  label: string;
  children: ReactNode;
  close: () => void;
};

function Dialog({ label, children, close }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      className="dialog-shell"
      onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
    >
      <div className="dialog-body relative text-center">
        <button type="button" className="dialog-close absolute grid place-items-center" aria-label="Close" onClick={close}>
          <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" stroke="currentColor" strokeWidth="1.7">
            <path d="M4 4 20 20M20 4 4 20" />
          </svg>
        </button>
        {children}
      </div>
    </dialog>
  );
}

export function BrandsDialog({ close, create }: { close: () => void; create: () => void }) {
  return (
    <Dialog label="Our Brands" close={close}>
      <h2>Our Brands</h2>
      <BrandSignature className="dialog-signature mx-auto" />
      <div className="brand-copy">
        <h3>Rachnakar Designs</h3>
        <p>Artwork inspired by Indian celebrations, from floral arches to gold-lit skylines.</p>
        <h3>Patrika Studio</h3>
        <p>Digital invitations and greetings you can make your own and share with loved ones.</p>
      </div>
      <button type="button" className="dialog-button primary" onClick={create}>Create a Wish</button>
    </Dialog>
  );
}

type WishDialogProps = {
  wish: Wish;
  received: boolean;
  close: () => void;
  create: () => void;
};

export function WishDialog({ wish, received, close, create }: WishDialogProps) {
  const [file, setFile] = useState<File>();
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState('');
  const nativeShare = file && navigator.canShare?.({ files: [file] });
  const title = received ? 'Happy New Year!' : 'Your Wish Is Ready';

  function download() {
    if (!file) return;
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(file);
    anchor.download = file.name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
  }

  async function share() {
    if (!file) return;
    if (nativeShare) {
      try {
        await navigator.share({ title: 'Happy New Year 2027', files: [file] });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    const url = greetingLink(wish);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setManualLink(url);
    }
  }

  return (
    <Dialog label={title} close={close}>
      <h2>{title}</h2>
      <GreetingCard wish={wish} signed onReady={setFile} />
      <div className="dialog-actions flex justify-center">
        <button type="button" className="dialog-button primary" disabled={!file} onClick={download}>Download PNG</button>
        <button type="button" className="dialog-button" disabled={!file} onClick={share} aria-live="polite">
          {copied ? 'Link Copied' : nativeShare ? 'Share' : 'Copy Link'}
        </button>
      </div>
      {manualLink && (
        <label className="manual-copy block">
          Copy this link to share your greeting
          <input className="block w-full" value={manualLink} onFocus={event => event.target.select()} readOnly />
        </label>
      )}
      <button type="button" className="edit-wish" onClick={received ? create : close}>
        {received ? 'Create a Wish' : 'Edit Wish'}
      </button>
    </Dialog>
  );
}