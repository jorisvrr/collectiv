import { questions } from '@/content/page';
import styles from './Questions.module.css';

/** Native disclosure elements: keyboard, focus and screen readers work without a script, and the browser can search in them. */
export function Questions() {
  return (
    <section id="vragen" className={styles.questions}>
      <h2>{questions.title}</h2>
      <div>
        {questions.items.map(({ question, answer }) => (
          <details key={question} className={styles.question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
