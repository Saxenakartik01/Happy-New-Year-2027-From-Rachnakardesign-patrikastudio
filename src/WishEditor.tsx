import { useState, type ChangeEvent } from 'react';
import { Flourish, Lettering, Sparkles } from './Artwork';
import GreetingCard from './GreetingCard';
import { initialWish, limits, styles, type Wish } from './wishes';

const fields = {
  sender: 'Your Name',
  recipient: 'Enter Recipient\u2019s Name',
  message: 'Write a Personal Message',
};

function FieldIcon({ name }: { name: keyof typeof fields | 'style' }) {
  return (
    <svg className="field-icon shrink-0" viewBox="0 0 34 34" fill="currentColor" aria-hidden="true">
      {name === 'sender' && <path d="M17 3a6.6 6.6 0 1 1 0 13.2A6.6 6.6 0 0 1 17 3ZM5 29Q5 19 14 18L17 21 20 18Q29 19 29 29Q29 31 27 31H7Q5 31 5 29" />}
      {name === 'recipient' && <path d="M14 4a6.6 6.6 0 1 1 0 13.2A6.6 6.6 0 0 1 14 4ZM1.5 29Q1.5 20 10 19L14 22 17 19Q25 20 25 29Q25 31 23 31H3Q1.5 31 1.5 29M26 9a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9M22 20Q33 18 34 28Q34 30 32 30H27Q28 23 22 20" />}
      {name === 'message' && <path d="M4 31 7 20 23 4Q25 2 27 4L32 9Q34 11 32 13L16 29ZM8 28 13 26 9 22ZM12 19 17 24 28 13 23 8Z" fillRule="evenodd" />}
      {name === 'style' && (
        <g fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12H30V18H4ZM6 18V29H28V18M14 18V22H20V18M13 12Q9 3 17 3Q24 3 21 12" />
        </g>
      )}
    </svg>
  );
}

type EditorProps = {
  wish: Wish;
  change: (wish: Wish) => void;
  generate: () => void;
};

export default function WishEditor({ wish, change, generate }: EditorProps) {
  const [personalized, setPersonalized] = useState(false);

  function updateText(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    event.target.setCustomValidity(value && !value.trim() ? 'Please fill out this field.' : '');
    setPersonalized(true);
    change({ ...wish, [name]: value });
  }

  return (
    <div className="stationery relative grow">
      <h2 className="editor-heading absolute inset-x-0" aria-label="Send a Little Happiness.">
        <svg aria-hidden="true" viewBox="0 0 941 205" fill="currentColor" className="w-full font-serif" fontStyle="italic" fontWeight="700">
          <Lettering x={482} y={86} size={75} width={378}>Send a Little</Lettering>
          <Lettering x={483} y={148} size={74} width={330}>Happiness.</Lettering>
          <Flourish x={476} y={189} />
        </svg>
      </h2>
      <svg viewBox="0 0 941 67" className="editor-lead absolute w-full" fill="currentColor" fontWeight="480">
        <Lettering x={475} y={23} size={24} width={469}>Create a personalized New Year greeting and</Lettering>
        <Lettering x={478} y={52} size={24} width={628}>share your warm wishes with the people who matter the most.</Lettering>
      </svg>
      <form
        className="wish-form absolute"
        aria-label="Personalize your New Year greeting"
        onSubmit={event => {
          event.preventDefault();
          generate();
        }}
      >
        <div className="wish-fields grid">
          {(Object.keys(fields) as (keyof typeof fields)[]).map(field => {
            const control = {
              id: field,
              name: field,
              value: wish[field],
              maxLength: limits[field],
              required: true,
              onChange: updateText,
            };
            return (
              <div className={`wish-field field-${field} flex`} key={field}>
                <label className="flex shrink-0 items-center" htmlFor={field}>
                  <FieldIcon name={field} />
                  <span>{fields[field]}</span>
                </label>
                <div className="field-box relative min-w-0 grow">
                  {field === 'message' ? (
                    <>
                      <textarea {...control} rows={3} />
                      {wish.message === initialWish.message && (
                        <div className="message-end pointer-events-none absolute inset-0" aria-hidden="true">
                          {wish.message} <Sparkles />
                        </div>
                      )}
                    </>
                  ) : (
                    <input {...control} type="text" autoComplete={field === 'sender' ? 'name' : 'off'} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <fieldset className="style-picker">
          <legend className="flex items-center"><FieldIcon name="style" /><span>Choose a Greeting Style</span></legend>
          <div className="style-options flex justify-between">
            {styles.map(style => (
              <label key={style} className="style-choice relative block text-center">
                <input
                  type="radio" className="sr-only" name="greeting-style" value={style}
                  checked={wish.style === style} onChange={() => change({ ...wish, style })}
                />
                <img src={`/images/${style.toLowerCase()}-sample.webp`} width="370" height="183" alt="" />
                <span>{style}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="generate-button relative mx-auto flex items-center justify-center" type="submit">
          <span>Generate Your Wish</span><Sparkles />
        </button>
      </form>
      <figure className="live-preview absolute">
        <figcaption className="preview-title absolute flex items-center justify-center"><span>Live Preview</span></figcaption>
        <GreetingCard wish={wish} signed={personalized} />
      </figure>
    </div>
  );
}