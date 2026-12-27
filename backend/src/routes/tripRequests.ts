import { Router, type RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { Schema, model } from 'mongoose';
import { User } from '../models/User.js';

const TripRequest = model('TripRequest', new Schema({
  traveler: {type: Schema.Types.ObjectId, ref: 'User', required: true},
  title: {type: String, required: true},
  date: String,
  travelers: Number,
  service: String,
  budget: Number,
  stops: [new Schema({title: String, note: String}, {_id:false})],
  preferences: [String],
  revision: {type:Number, default:0},
  responses: {type: Map, of: new Schema({
    agency: String, declined: Boolean, total: Number, assignment: String, inclusions: String,
  }, {_id:false})},
}, {timestamps:true, versionKey:false}));

const router = Router();
const authorize = (agency:boolean): RequestHandler => async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return res.status(401).json({message:'Please sign in again.'});
  const role = agency ? 'travel-agency' : 'traveler';
  let id: string;
  try {
    const payload = jwt.verify(token, secret);
    if (typeof payload === 'string' || typeof payload.sub !== 'string' || payload.role !== role)
      return res.status(403).json({message:'This account cannot perform that action.'});
    id = payload.sub;
  } catch {
    return res.status(401).json({message:'Please sign in again.'});
  }
  try {
    const user = await User.findOne({_id:id, role, ...(agency ? {agencyApprovalStatus:'approved'} : {})}).select('fullName').lean();
    if (!user) return res.status(403).json({message:'Account access denied.'});
    res.locals.userId = user._id;
    res.locals.agencyName = agency ? user.fullName : undefined;
    next();
  } catch (error) { next(error); }
};

router.post(['/', '/:id'], authorize(false), async (req, res, next) => {
  const {title, date, budget, stops, preferences, travelers, service} = req.body ?? {};
  const valid = (value: unknown, max: number) => typeof value === 'string' && value.trim() && value.length <= max;
  if (!valid(title, 150)) return res.status(400).json({message:'Enter a trip name or region up to 150 characters.'});
  const quick = service !== undefined;
  if (quick && (!['Tour Package + 4WD Transport','Tour Package Only','4WD / Bus Transport Only'].includes(service)
      || !Number.isInteger(travelers) || travelers < 1 || travelers > 15 || date !== ''))
    return res.status(400).json({message:'Select a service and enter 1 to 15 travelers.'});
  if (!quick && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date))
    return res.status(400).json({message:'Enter a valid start date in YYYY-MM-DD format.'});
  if (!Number.isSafeInteger(budget) || budget <= 0)
    return res.status(400).json({message:'Enter a positive budget in whole NPR.'});
  if (!Array.isArray(stops) || stops.length > 100 || !stops.every(stop =>
    valid(stop?.title, 200) && typeof stop.note === 'string' && stop.note.length <= 1000))
    return res.status(400).json({message:'Use up to 100 stops with titles under 201 characters and notes up to 1,000 characters.'});
  if (!Array.isArray(preferences) || preferences.length > 3 || !preferences.every(p => valid(p,100)))
    return res.status(400).json({message:'Invalid trip preferences.'});
  try {
    const fields = {
      traveler:res.locals.userId, title:title.trim(), date, budget, preferences, ...(quick ? {travelers, service} : {}),
      stops:stops.map(({title,note}) => ({title:title.trim(),note:note.trim()})),
    };
    if (req.params.id) {
      if (typeof req.params.id !== 'string' || !/^[a-f0-9]{24}$/i.test(req.params.id)) return res.sendStatus(400);
      const updated = await TripRequest.findOneAndUpdate(
        {_id:req.params.id, traveler:res.locals.userId, service:{$exists:quick}},
        {$set:fields, $unset:{responses:1}, $inc:{revision:1}}, {new:true, runValidators:true});
      if (!updated) return res.status(404).json({message:'Request not found.'});
      return res.json({id:updated._id});
    }
    const request = await TripRequest.create(fields);
    res.status(201).json({id:request._id});
  } catch (error) { next(error); }
});

router.post('/:id/response', authorize(true), async (req,res,next) => {
  const agency = res.locals.agencyName;
  if (!agency) return res.sendStatus(403);
  const {total, assignment, inclusions, declined, revision} = req.body ?? {};
  if (typeof req.params.id !== 'string' || !/^[a-f0-9]{24}$/i.test(req.params.id) || !Number.isSafeInteger(revision) || revision < 0)
    return res.status(400).json({message:'Invalid request version.'});
  if (declined !== true && (!Number.isSafeInteger(total) || total < 1 ||
      typeof assignment !== 'string' || !assignment.trim() || assignment.length > 200 ||
      typeof inclusions !== 'string' || !inclusions.trim() || inclusions.length > 3000))
    return res.status(400).json({message:'Enter a positive whole NPR total, an assignment and inclusion notes.'});
  const response = declined === true ? {agency, declined:true} :
    {agency, declined:false, total, assignment:assignment.trim(), inclusions:inclusions.trim()};
  try {
    const result = await TripRequest.updateOne({
      _id:req.params.id,
      ...(revision ? {revision} : {$or:[{revision:0},{revision:{$exists:false}}]}),
    }, {$set:{['responses.' + res.locals.userId]:response}}, {runValidators:true});
    if (!result.matchedCount) return res.status(409).json({message:'The traveler changed this request. Review the latest plan before replying.'});
    res.json({response});
  } catch (error) { next(error); }
});

router.get('/mine', authorize(false), async (_req, res, next) => {
  try {
    const requests = await TripRequest.find({traveler:res.locals.userId}).sort({createdAt:-1}).lean();
    res.json({requests:requests.map(({responses,...item})=>({
      ...item, proposals:Object.values(responses || {}).filter(reply=>!reply.declined),
    }))});
  } catch (error) { next(error); }
});

router.get('/', authorize(true), async (_req, res, next) => {
  try {
    const requests = await TripRequest.find().sort({createdAt:-1}).populate('traveler','fullName -_id').lean();
    const key = String(res.locals.userId);
    res.json({requests:requests.flatMap(({responses,...item})=>{
      const proposal = responses?.[key];
      return proposal?.declined ? [] : [{...item,proposal}];
    })});
  } catch (error) { next(error); }
});

export default router;
