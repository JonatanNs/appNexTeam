import { Routes } from '@angular/router';
import {AdminPage} from './pages/admin-page/admin-page';
import {AdminUserManagement} from './pages/admin-user-management/admin-user-management';
import {FormAdduser} from './pages/admin-user-management/components/form-adduser/form-adduser';
import {FormUpdateUser} from './pages/admin-user-management/components/form-update-user/form-update-user';


export const ADMIN_ROUTES: Routes = [
  { path: "", component: AdminPage, title: "Administration" },
  { path: "gestion-utilisateurs", component: AdminUserManagement, title: "Gestion des utilisateurs" },
  { path: "gestion-utilisateurs/ajouter-utilisateur", component: FormAdduser, title: "Ajouter un utilisateur" },
  { path: "gestion-utilisateurs/:publicId/modifier", component: FormUpdateUser, title: "Modifier un utilisateur" }
];
