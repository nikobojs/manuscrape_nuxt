ALTER TABLE "DynamicProjectField" RENAME TO "dynamic_project_fields";--> statement-breakpoint
ALTER TABLE "FileUpload" RENAME TO "file_uploads";--> statement-breakpoint
ALTER TABLE "ImageUpload" RENAME TO "image_uploads";--> statement-breakpoint
ALTER TABLE "ObservationTag" RENAME TO "observation_tags";--> statement-breakpoint
ALTER TABLE "Observation" RENAME TO "observations";--> statement-breakpoint
ALTER TABLE "ProjectAccess" RENAME TO "project_access";--> statement-breakpoint
ALTER TABLE "ProjectExport" RENAME TO "project_exports";--> statement-breakpoint
ALTER TABLE "ProjectField" RENAME TO "project_fields";--> statement-breakpoint
ALTER TABLE "ProjectInvitation" RENAME TO "project_invitations";--> statement-breakpoint
ALTER TABLE "Project" RENAME TO "projects";--> statement-breakpoint
ALTER TABLE "ResetPasswordToken" RENAME TO "reset_password_tokens";--> statement-breakpoint
ALTER TABLE "Tag" RENAME TO "tags";--> statement-breakpoint
ALTER TABLE "User" RENAME TO "users";--> statement-breakpoint
ALTER TABLE "file_uploads" DROP CONSTRAINT "FileUpload_file_path_unique";--> statement-breakpoint
ALTER TABLE "image_uploads" DROP CONSTRAINT "ImageUpload_file_path_unique";--> statement-breakpoint
ALTER TABLE "project_exports" DROP CONSTRAINT "ProjectExport_file_path_unique";--> statement-breakpoint
ALTER TABLE "dynamic_project_fields" DROP CONSTRAINT "DynamicProjectField_project_id_Project_id_fk";
--> statement-breakpoint
ALTER TABLE "dynamic_project_fields" DROP CONSTRAINT "DynamicProjectField_field0_id_ProjectField_id_fk";
--> statement-breakpoint
ALTER TABLE "dynamic_project_fields" DROP CONSTRAINT "DynamicProjectField_field1_id_ProjectField_id_fk";
--> statement-breakpoint
ALTER TABLE "file_uploads" DROP CONSTRAINT "FileUpload_observation_id_Observation_id_fk";
--> statement-breakpoint
ALTER TABLE "image_uploads" DROP CONSTRAINT "ImageUpload_project_field_id_ProjectField_id_fk";
--> statement-breakpoint
ALTER TABLE "image_uploads" DROP CONSTRAINT "ImageUpload_observation_id_Observation_id_fk";
--> statement-breakpoint
ALTER TABLE "observation_tags" DROP CONSTRAINT "ObservationTag_observation_id_Observation_id_fk";
--> statement-breakpoint
ALTER TABLE "observation_tags" DROP CONSTRAINT "ObservationTag_tag_id_Tag_id_fk";
--> statement-breakpoint
ALTER TABLE "observation_tags" DROP CONSTRAINT "ObservationTag_created_by_id_User_id_fk";
--> statement-breakpoint
ALTER TABLE "observations" DROP CONSTRAINT "Observation_project_id_Project_id_fk";
--> statement-breakpoint
ALTER TABLE "observations" DROP CONSTRAINT "Observation_user_id_User_id_fk";
--> statement-breakpoint
ALTER TABLE "project_access" DROP CONSTRAINT "ProjectAccess_user_id_User_id_fk";
--> statement-breakpoint
ALTER TABLE "project_access" DROP CONSTRAINT "ProjectAccess_project_id_Project_id_fk";
--> statement-breakpoint
ALTER TABLE "project_exports" DROP CONSTRAINT "ProjectExport_user_id_User_id_fk";
--> statement-breakpoint
ALTER TABLE "project_exports" DROP CONSTRAINT "ProjectExport_project_id_Project_id_fk";
--> statement-breakpoint
ALTER TABLE "project_fields" DROP CONSTRAINT "ProjectField_project_id_Project_id_fk";
--> statement-breakpoint
ALTER TABLE "project_invitations" DROP CONSTRAINT "ProjectInvitation_inviter_id_User_id_fk";
--> statement-breakpoint
ALTER TABLE "project_invitations" DROP CONSTRAINT "ProjectInvitation_project_id_Project_id_fk";
--> statement-breakpoint
ALTER TABLE "projects" DROP CONSTRAINT "Project_author_id_User_id_fk";
--> statement-breakpoint
ALTER TABLE "reset_password_tokens" DROP CONSTRAINT "ResetPasswordToken_user_id_User_id_fk";
--> statement-breakpoint
ALTER TABLE "tags" DROP CONSTRAINT "Tag_project_id_Project_id_fk";
--> statement-breakpoint
ALTER TABLE "tags" DROP CONSTRAINT "Tag_created_by_id_User_id_fk";
--> statement-breakpoint
ALTER TABLE "observation_tags" DROP CONSTRAINT "ObservationTag_observation_id_tag_id_pk";--> statement-breakpoint
ALTER TABLE "project_access" DROP CONSTRAINT "ProjectAccess_project_id_user_id_pk";--> statement-breakpoint
ALTER TABLE "observation_tags" ADD CONSTRAINT "observation_tags_observation_id_tag_id_pk" PRIMARY KEY("observation_id","tag_id");--> statement-breakpoint
ALTER TABLE "project_access" ADD CONSTRAINT "project_access_project_id_user_id_pk" PRIMARY KEY("project_id","user_id");--> statement-breakpoint
ALTER TABLE "dynamic_project_fields" ADD CONSTRAINT "dynamic_project_fields_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "dynamic_project_fields" ADD CONSTRAINT "dynamic_project_fields_field0_id_project_fields_id_fk" FOREIGN KEY ("field0_id") REFERENCES "public"."project_fields"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dynamic_project_fields" ADD CONSTRAINT "dynamic_project_fields_field1_id_project_fields_id_fk" FOREIGN KEY ("field1_id") REFERENCES "public"."project_fields"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_uploads" ADD CONSTRAINT "file_uploads_observation_id_observations_id_fk" FOREIGN KEY ("observation_id") REFERENCES "public"."observations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "image_uploads" ADD CONSTRAINT "image_uploads_project_field_id_project_fields_id_fk" FOREIGN KEY ("project_field_id") REFERENCES "public"."project_fields"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "image_uploads" ADD CONSTRAINT "image_uploads_observation_id_observations_id_fk" FOREIGN KEY ("observation_id") REFERENCES "public"."observations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observation_tags" ADD CONSTRAINT "observation_tags_observation_id_observations_id_fk" FOREIGN KEY ("observation_id") REFERENCES "public"."observations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observation_tags" ADD CONSTRAINT "observation_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observation_tags" ADD CONSTRAINT "observation_tags_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observations" ADD CONSTRAINT "observations_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observations" ADD CONSTRAINT "observations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_access" ADD CONSTRAINT "project_access_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_access" ADD CONSTRAINT "project_access_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_exports" ADD CONSTRAINT "project_exports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_exports" ADD CONSTRAINT "project_exports_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_fields" ADD CONSTRAINT "project_fields_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_inviter_id_users_id_fk" FOREIGN KEY ("inviter_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reset_password_tokens" ADD CONSTRAINT "reset_password_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_uploads" ADD CONSTRAINT "file_uploads_file_path_unique" UNIQUE("file_path");--> statement-breakpoint
ALTER TABLE "image_uploads" ADD CONSTRAINT "image_uploads_file_path_unique" UNIQUE("file_path");--> statement-breakpoint
ALTER TABLE "project_exports" ADD CONSTRAINT "project_exports_file_path_unique" UNIQUE("file_path");