alter table public.profiles
  add constraint full_name_length check (char_length(full_name) <= 100),
  add constraint college_length check (college is null or char_length(college) <= 200),
  add constraint degree_length check (degree is null or char_length(degree) <= 200),
  add constraint location_length check (location is null or char_length(location) <= 100),
  add constraint skills_total_length check (char_length(array_to_string(skills, ',')) <= 1500),
  add constraint github_url_length check (github_url is null or char_length(github_url) <= 300),
  add constraint linkedin_url_length check (linkedin_url is null or char_length(linkedin_url) <= 300),
  add constraint portfolio_url_length check (portfolio_url is null or char_length(portfolio_url) <= 300);

alter table public.projects
  add constraint tech_total_length check (char_length(array_to_string(tech_stack, ',')) <= 800),
  add constraint project_url_length check (project_url is null or char_length(project_url) <= 300),
  add constraint repo_url_length check (repo_url is null or char_length(repo_url) <= 300);