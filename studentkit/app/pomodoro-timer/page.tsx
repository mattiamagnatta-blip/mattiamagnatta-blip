import ToolPage, { toolMetadata, type Faq } from '@/components/ToolPage';
import Pomodoro from '@/components/tools/Pomodoro';

const slug = 'pomodoro-timer';
export const metadata = toolMetadata(slug);

const faqs: Faq[] = [
  { q: 'What is the Pomodoro Technique?', a: 'It is a time-management method created by Francesco Cirillo. You work with full focus for 25 minutes, take a 5-minute break, and after four focus sessions take a longer 15–30 minute break.' },
  { q: 'Does the timer keep running if I switch tabs?', a: 'Yes. The timer is based on the clock, not on screen updates, so it stays accurate in a background tab. The remaining time also shows in your browser tab title.' },
  { q: 'Can I change the session length?', a: 'Yes. Open Settings to set custom focus, short break and long break lengths, and how many focus sessions come before a long break. Your settings are saved in your browser.' },
  { q: 'Is 25 minutes the best length?', a: 'It is a good starting point. Some students prefer 50 minutes of focus with a 10-minute break for deep work like essays or problem sets. Experiment and keep what works.' },
  { q: 'Why didn’t I hear the alarm?', a: 'Phones on silent and some browsers block sound until you interact with the page. Press Start at least once, keep your volume up, and allow notifications if asked.' },
];

export default function Page() {
  return (
    <ToolPage slug={slug} faqs={faqs} guide={
      <>
        <h2>How to use the Pomodoro study timer</h2>
        <p>
          Press <strong>Start</strong> to begin a 25-minute focus session. When it ends, you will hear a short chime and the
          timer automatically switches to a 5-minute break. After every four focus sessions, you get a longer 15-minute break.
          Use <strong>Pause</strong> if you are interrupted, <strong>Reset</strong> to restart the current session, or{' '}
          <strong>Skip</strong> to jump to the next one. The counter keeps track of how many focus sessions you have completed.
        </p>
        <p>
          Open <strong>Settings</strong> to customize every interval. The timer works on phones, tablets and laptops, keeps
          accurate time in a background tab, and shows the countdown in your browser tab so you can glance at it while you work.
        </p>
        <h2>Why the Pomodoro Technique works for studying</h2>
        <p>
          Long, unstructured study sessions make it easy to drift onto your phone. Short, timed sprints give your brain a clear
          finish line, which makes it easier to start and to stay focused. Regular breaks reduce mental fatigue and help you
          retain what you studied. Counting sessions also makes progress visible: “four Pomodoros of chemistry” is far more
          concrete than “studied for a while.”
        </p>
        <h2>Tips for a better study session</h2>
        <ul>
          <li><strong>Pick one task per Pomodoro.</strong> Write it down before you press Start, like “finish 10 calculus problems.”</li>
          <li><strong>Silence notifications.</strong> Put your phone face-down or in another room during focus time.</li>
          <li><strong>Really take the break.</strong> Stand up, stretch, refill your water. Avoid starting a video you won’t stop.</li>
          <li><strong>Plan by Pomodoros.</strong> Estimate how many sessions a big assignment needs and spread them across the week.</li>
          <li><strong>Review at the end.</strong> In your last session, quickly summarize what you learned to lock it in.</li>
        </ul>
        <p>
          Writing an essay during your sessions? Keep the <a href="/word-counter/">word counter</a> open in another tab, and
          use the <a href="/citation-generator/">citation generator</a> to build your works-cited page as you go.
        </p>
      </>
    }>
      <Pomodoro />
    </ToolPage>
  );
}
