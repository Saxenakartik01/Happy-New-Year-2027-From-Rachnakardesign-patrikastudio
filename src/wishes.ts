export const styles = ['Royal', 'Floral', 'Minimal', 'Festive'] as const;

export type Wish = {
  sender: string;
  recipient: string;
  message: string;
  style: typeof styles[number];
};

export const initialWish: Wish = {
  sender: 'Rachit',
  recipient: 'Ananya',
  message: 'May this New Year bring new opportunities, joyful moments and endless happiness to you and your family!',
  style: 'Royal',
};

export const limits = { sender: 36, recipient: 36, message: 240 };

// Keep the personal message in the URL fragment, not the server request.
export function greetingLink(wish: Wish) {
  const url = new URL(location.href);
  url.hash = `greeting?${new URLSearchParams(wish)}`;
  return url.toString();
}

export function readGreeting(): Wish | null {
  if (!location.hash.startsWith('#greeting?')) return null;
  const params = new URLSearchParams(location.hash.slice('#greeting?'.length));
  const style = styles.find(name => name === params.get('style'));
  const sender = params.get('sender')?.trim();
  const recipient = params.get('recipient')?.trim();
  const message = params.get('message')?.trim();
  if (!style || !sender || !recipient || !message) return null;
  if (sender.length > limits.sender || recipient.length > limits.recipient || message.length > limits.message) return null;
  return { sender, recipient, message, style };
}