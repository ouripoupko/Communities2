import { Ibc } from '@ouripoupko/ibc';
import { readSilently, write, deploy, setPublic } from '../ibc';
import type { IProfile } from '../interfaces';
import { sourceOf } from './sources';

/** The label the profile contract is deployed with, by which it is found again. */
export const PROFILE_CONTRACT_NAME = 'communities-profile';

/**
 * Deploys the user's profile contract, public so that others can read it:
 * silently if the user trusts the app with it, and otherwise the user
 * approves (and decides) on their node.
 */
export async function deployProfile(): Promise<string> {
  return await deploy({ source: sourceOf('Profile.sol'), name: PROFILE_CONTRACT_NAME, public: true });
}

/** Lets anyone read the user's profile: silently if they let the app, otherwise on the node's approval page. */
export async function makeProfilePublic(contractId: string): Promise<void> {
  await setPublic(contractId, true);
}

export async function getProfile(contractId: string): Promise<IProfile> {
  return await readSilently(contractId, 'getProfile') as IProfile;
}

/** Reads another agent's profile on their node, if they made it public. No sign-in needed. */
export async function getPublicProfile(node: string, agent: string, contractId: string): Promise<IProfile> {
  return await Ibc.publicRead(node, agent, contractId, 'getProfile') as IProfile;
}

export async function setProfile(contractId: string, profile: IProfile): Promise<void> {
  await write(contractId, 'setProfile', { ...profile });
}
