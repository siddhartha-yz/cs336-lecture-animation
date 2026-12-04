import type {Shot} from '../../timeline';
import {Stage, Clock, P, ease, type Painter} from './geometry';
import {sharedCrawl, overlappingMonths, frontierQueue, addressCollisions} from './crawl';
import {whichArchive, warcWet} from './extraction';
import {encyclopediaSelection, snapshotCanLag} from './encyclopedia';
import {repoAndEvents, archiveOfEvents} from './software';
import {paperIsNotText, permissionsPerItem} from './records';

const scenes:Record<string,Painter>={
  shared_crawl:sharedCrawl,
  overlapping_months:overlappingMonths,
  frontier_queue:frontierQueue,
  address_collisions:addressCollisions,
  which_archive:whichArchive,
  warc_wet:warcWet,
  encyclopedia_selection:encyclopediaSelection,
  snapshot_can_lag:snapshotCanLag,
  repo_and_events:repoAndEvents,
  archive_of_events:archiveOfEvents,
  paper_is_not_text:paperIsNotText,
  permissions_per_item:permissionsPerItem,
};

export function paintAct3(g:Stage,b:Clock,row:Shot) {
  scenes[row.id](g,b);
  // Pass the gold measurement bracket through the join. Retire each old
  // record face before the incoming instrument can put ink in the same space.
  if(row.kind==='question')return;
  const exit=ease((b.remaining-1)/19);
  // After the full-strength held question, open the new cross-section as
  // the shared compositor finishes releasing the two archive records.
  const enter=row.id==='warc_wet'?ease((b.frame-b.row.cues.return)/21):1;
  if(exit*enter<1)for(const m of g.items){
    const carry=m.kind==='path'&&m.color===P.gold?.58:0;
    m.a*=enter*(carry+(1-carry)*exit);
  }
}
