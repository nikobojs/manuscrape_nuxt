import * as yup from "yup";
import type { FieldType } from "../types";
import { FieldTypeValues } from "../utils/observationFields";

export const NewProjectFieldSchema = yup
  .object({
    label: yup.string().required().min(1).max(256),
    type: yup.mixed<FieldType>().required().oneOf(FieldTypeValues).required(),
    required: yup.boolean().required(),
    choices: yup.array().of(yup.string().required()).optional(),
    index: yup.number().required(),
  })
  .required();

export const NewProjectSchema = yup
  .object({
    name: yup
      .string()
      .required("You need to insert a name")
      .min(1)
      .max(128, "The name is too long"),
    description: yup.string().required().max(4095),
    fields: yup.array().of(NewProjectFieldSchema).max(100).required(),
  })
  .required();
