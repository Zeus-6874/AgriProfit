/**
 * AgriProfit authentication controllers.
 * Purpose: translate service results into API_CONTRACT responses using the
 * private user shape.
 * Inputs: validated requests.
 * Side effects: writes responses.
 */
import { agpRegisterUser, agpLoginUser } from '../services/agpAuthService.js';
import { agpSendData } from '../utils/agpResponse.js';
import { agpToPrivateUser } from '../utils/agpProjections.js';

export async function agpPostRegister(req, res) {
  const { user, token } = await agpRegisterUser(req.body);
  return agpSendData(res, { user: agpToPrivateUser(user), token }, 201);
}

export async function agpPostLogin(req, res) {
  const { user, token } = await agpLoginUser(req.body);
  return agpSendData(res, { user: agpToPrivateUser(user), token }, 200);
}

export async function agpGetMe(req, res) {
  return agpSendData(res, agpToPrivateUser(req.user), 200);
}
