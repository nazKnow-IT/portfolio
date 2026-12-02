// Stand-in for the AI coordinator in the public demo. No model and no network:
// it recognises a few kinds of request and calls the same planner functions that
// the real agent's tools call. The Gemini version needs a private key, so it runs locally.
import {clone,validateProject,datesBetween,inspectDependencies,scheduleProject,createProposal} from './planner.js';

const WEEKDAYS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const MALAY=['ahad','isnin','selasa','rabu','khamis','jumaat','sabtu'];
const dayName=d=>WEEKDAYS[new Date(d).getUTCDay()].replace(/^./,c=>c.toUpperCase());
const AWAY=/unavailable|not available|busy|sick|away|absent|can['’]?t|cannot|not free|drop(s|ped)? out|\bout\b|\boff\b|tak (boleh|dapat|ada)|tidak|sakit|sibuk|cuti/i;

function datesFor(goal,project,today) {
  const days=datesBetween(project.startDate,project.deadline),g=goal.toLowerCase(),found=new Set(),asked=[];
  for(const d of g.match(/\d{4}-\d{2}-\d{2}/g)||[]){asked.push(d);if(days.includes(d))found.add(d);}
  const tomorrow=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
  if(/\b(today|hari ini)\b/.test(g)){asked.push('today');if(days.includes(today))found.add(today);}
  if(/\b(tomorrow|esok)\b/.test(g)){asked.push('tomorrow');if(days.includes(tomorrow))found.add(tomorrow);}
  WEEKDAYS.forEach((w,i)=>{if(new RegExp(`\\b(${w}|${MALAY[i]})s?\\b`).test(g)){asked.push(w);days.filter(d=>new Date(d).getUTCDay()===i).forEach(d=>found.add(d));}});
  if(/all week|whole week|every day|drop(s|ped)? out|semua hari/.test(g)){asked.push('every day');days.forEach(d=>found.add(d));}
  return {days,asked,dates:[...found].sort()};
}

export async function runDemo(project,goal,{today,emit,signal}) {
  validateProject(project);
  const stopped=()=>new DOMException('Cancelled','AbortError');
  const wait=()=>new Promise((ok,no)=>{const t=setTimeout(ok,450);signal?.addEventListener('abort',()=>{clearTimeout(t);no(stopped());},{once:true});});
  const use=async(name,fn)=>{emit({type:'tool_start',name});await wait();if(signal?.aborted)throw stopped();const result=fn();emit({type:'tool_result',name,result});return result;};
  const done=(message,extra={})=>emit({type:'done',output:{message,questions:extra.questions||[],assumptions:[]},proposal:extra.proposal||null});
  const title=id=>project.tasks.find(t=>t.id===id)?.title||id, who=id=>project.members.find(m=>m.id===id)?.name||'Unassigned';
  const list=xs=>xs.map(x=>'• '+x).join('\n');
  await use('read_project',()=>clone(project));
  const words=goal.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  const person=project.members.find(m=>words.includes(m.name.toLowerCase().split(/\s+/)[0]));
  const stage=async(tasks,summary,evidence,availabilityChanges)=>{
    let proposal;
    await use('propose_plan',()=>{
      proposal=createProposal(project,tasks,summary,evidence,{availabilityChanges});
      return {proposalId:proposal.id,feasible:proposal.schedule.feasible,changes:proposal.changes,unscheduled:proposal.schedule.unscheduled,needsHumanReview:true};
    });
    return proposal;
  };
  const moves=p=>p.changes.filter(c=>c.before&&c.before.ownerId!==c.after.ownerId).map(c=>`${c.title}: ${who(c.before.ownerId)} → ${who(c.after.ownerId)}`);
  const example=(project.members.find(m=>m.id==='ali')||project.members[0]).name;

  if(AWAY.test(goal)&&(person||!/block|risk|status/i.test(goal))) {
    if(!person)return done('I could not match a team member in that request.',{questions:['Who is unavailable? The team is '+project.members.map(m=>m.name).join(', ')+'.']});
    const {dates,days,asked}=datesFor(goal,project,today);
    if(!dates.length)return done(asked.length?`That day is outside this project’s window (${days[0]} to ${days.at(-1)}).`:`Which day is ${person.name} unavailable?`,{questions:['Choose from: '+days.map(d=>`${dayName(d)} ${d}`).join(', ')+'.']});
    const availabilityChanges=dates.map(date=>({memberId:person.id,date,hours:0})),p=clone(project);
    availabilityChanges.forEach(c=>p.members.find(m=>m.id===c.memberId).availability[c.date]=0);
    const r=await use('evaluate_delay',()=>({current:scheduleProject(p),recovery:scheduleProject(p,{reassign:true})}));
    const keep=r.current.feasible,owners=keep?{}:r.recovery.owners;
    const tasks=clone(project.tasks).map(t=>({...t,ownerId:owners[t.id]||t.ownerId}));
    const off=dates.map(dayName).join(', ');
    const proposal=await stage(tasks,`${person.name} is unavailable on ${off}. ${keep?'The current owners still fit the deadline.':'Unstarted work may move to other members.'} Calculated by the planner, without an AI model.`,[`Your request: ${goal.slice(0,200)}`],availabilityChanges);
    const m=moves(proposal);
    return done(proposal.schedule.feasible
      ?`${person.name} off on ${off}: the deadline still holds.\n${m.length?list(m):'No owner has to change.'}\nNothing is applied until you approve it.`
      :`Even after moving work, ${proposal.schedule.unscheduled.length} task(s) do not fit:\n${list(proposal.schedule.unscheduled.map(x=>title(x.taskId)+': '+x.reason))}\nYou can review it, but it cannot be approved.`,{proposal});
  }
  if(/block|risk|stuck|depend|halang/i.test(goal)&&!/status|report|laporan/i.test(goal)) {
    await use('inspect_dependencies',()=>inspectDependencies(project.tasks));
    const s=await use('calculate_schedule',()=>scheduleProject(project));
    const open=project.tasks.filter(t=>t.status!=='done');
    const key=open.map(t=>({t,n:s.descendants[t.id].filter(id=>open.some(o=>o.id===id)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
    return done([
      s.feasible?'No scheduling conflict: all remaining work fits the declared hours.':'These tasks do not fit:\n'+list(s.unscheduled.map(x=>title(x.taskId)+': '+x.reason)),
      key.length?'Watch these first, because other work waits on them:\n'+list(key.map(x=>`${x.t.title} (${who(x.t.ownerId)}) holds up ${x.n} task${x.n>1?'s':''}`)):''
    ].filter(Boolean).join('\n'));
  }
  if(/status|report|progress|update|laporan/i.test(goal)&&!/project plan/i.test(goal)) {
    const r=await use('prepare_status_report',()=>({completed:project.tasks.filter(t=>t.status==='done').map(t=>t.title),blocked:project.tasks.filter(t=>t.status==='blocked').map(t=>({task:t.title,reason:t.notes})),schedule:scheduleProject(project)}));
    return done(`${r.completed.length} of ${project.tasks.length} tasks are done and ${r.schedule.totalRemainingHours} estimated hours remain before ${project.deadline}.\n${list(r.schedule.capacity.map(c=>`${who(c.memberId)}: ${c.plannedHours}h planned of ${c.availableHours}h available`))}\n${r.schedule.feasible?'The schedule fits.':r.schedule.unscheduled.length+' task(s) do not fit yet.'}`);
  }
  if(/plan|schedule|jadual|rancang/i.test(goal)) {
    if(!project.tasks.length)return done('This project has no tasks yet. Writing new tasks from a brief needs the AI version. Add tasks on the board, or select Load sample.');
    const s=await use('calculate_schedule',()=>scheduleProject(project,{reassign:true}));
    const proposal=await stage(clone(project.tasks).map(t=>({...t,ownerId:s.owners[t.id]||t.ownerId})),'Owners rechecked against skills and declared hours. Calculated by the planner, without an AI model.',[],[]);
    const m=moves(proposal);
    return done(`${proposal.schedule.feasible?'A plan that fits everyone’s hours is ready to review.':'The plan still has work that does not fit.'}\n${m.length?list(m):'The current owners already work.'}`,{proposal});
  }
  done('This public demo understands a few kinds of request. The full AI version, which reads free text, runs locally with Gemini.',{questions:[`Try: “${example} is unavailable tomorrow”, “What is blocking us?”, “Prepare a status update” or “Build a project plan”.`]});
}
