import { parseId } from '../utils/http.js';


export const validateIds = (...names) => (req, res, next) => {
  for (const name of names) {
    if (parseId(req.params[name]) === null) {
      return res.status(422).json({ error: `Paramètre ${name} invalide` });
    }
  }
  next();
};
