import * as v from 'valibot';
import { nameInput } from './common';

/** The name field of every shop and section form. */
export const shopNameSchema = v.object({ name: nameInput });
