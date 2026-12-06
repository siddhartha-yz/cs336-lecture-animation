import {type Scene, ease} from './ink';
import {checker, proxy, endpoint} from './objectives';
import {reinforce, reuse} from './updates';
import {clipping} from './clipping';
import {policies, critic, sampledKL, returns} from './machinery';
import {question, verdict} from './preference';

const scenes: Record<string, Scene> = {
  erdos_and_the_checker: checker,
  one_judge_many_updates: proxy,
  a_game_has_an_endpoint: endpoint,
  reward_weights_the_logprob: reinforce,
  yesterday_sampled_today_scores: reuse,
  clipping_depends_on_sign: clipping,
  two_policies_two_jobs: policies,
  the_critic_has_two_jobs: critic,
  clamping_a_sampled_kl: sampledKL,
  undiscounted_returns: returns,
  could_dpo_replace_it: question,
  a_verdict_is_not_a_pair: verdict,
};

export const paintAct1: Scene = (g,b) => {
  scenes[b.row.id](g,b);
  // Leave the last question fully composed throughout the silent hold.
  const opacity=ease(b.frame/24)*(b.row.kind==='question'?1:ease((b.remaining-1)/26));
  if(opacity<1) for(const mark of g.items) mark.a*=opacity;
};
