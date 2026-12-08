import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
export const statuses=['todo','in_progress','review','done'];
export const priorities=['low','medium','high','urgent'];
export const types=['task','bug','story'];
export const roles=['owner','admin','member'];
export const sprintStatuses=['planned','active','completed'];
export const idPattern=/^[a-f0-9]{24}$/i;
export class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
export function fail(status,message){throw new HttpError(status,message);}
export function str(value,name,max=200,min=1){if(typeof value!=='string'||value.trim().length<min||value.trim().length>max)fail(400,`${name} must contain ${min}-${max} characters`);return value.trim();}
export function choice(value,values,name){if(!values.includes(value))fail(400,`Invalid ${name}`);return value;}
export function id(value,name='ID'){if(typeof value!=='string'||!idPattern.test(value))fail(400,`Invalid ${name}`);return value;}
export function optionalId(value,name){return value===null||value===''?null:id(value,name);}
export function date(value,name){if(value===null||value==='')return null;if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail(400,`Invalid ${name}`);const d=new Date(value+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)fail(400,`Invalid ${name}`);return d;}
export function email(value){const v=str(value,'Email',254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))fail(400,'Invalid email');return v;}
export function passwordHash(password){const salt=randomBytes(16).toString('hex');return `${salt}:${scryptSync(password,salt,64).toString('hex')}`;}
export function verifyPassword(password,encoded){try{const [salt,key]=encoded.split(':');const actual=scryptSync(password,salt,64);const expected=Buffer.from(key,'hex');return expected.length===actual.length&&timingSafeEqual(actual,expected);}catch{return false;}}
export function roleFor(workspace,userId){return workspace.members.find(m=>String(m.user?._id??m.user)===String(userId))?.role??null;}
export function canManage(role){return role==='owner'||role==='admin';}
export function issuePatch(body,creating=false){const patch={};const has=k=>Object.hasOwn(body,k);if(creating||has('title'))patch.title=str(body.title,'Title',160);if(has('description'))patch.description=str(body.description,'Description',10000,0);if(has('status'))patch.status=choice(body.status,statuses,'status');if(has('priority'))patch.priority=choice(body.priority,priorities,'priority');if(has('type'))patch.type=choice(body.type,types,'type');if(has('assignee'))patch.assignee=optionalId(body.assignee,'assignee');if(has('sprint'))patch.sprint=optionalId(body.sprint,'sprint');if(has('dueDate'))patch.dueDate=date(body.dueDate,'due date');if(has('points')){if(!Number.isInteger(body.points)||body.points<0||body.points>100)fail(400,'Points must be an integer from 0 to 100');patch.points=body.points;}return patch;}
export function metrics(issues){const byStatus=Object.fromEntries(statuses.map(s=>[s,0]));let completedPoints=0,totalPoints=0;for(const issue of issues){if(Object.hasOwn(byStatus,issue.status))byStatus[issue.status]++;totalPoints+=issue.points||0;if(issue.status==='done')completedPoints+=issue.points||0;}return {total:issues.length,byStatus,totalPoints,completedPoints,completion:issues.length?Math.round(100*byStatus.done/issues.length):0};}
