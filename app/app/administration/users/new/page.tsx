import { redirect } from 'next/navigation';

export default function AdministrationNewUserRedirectPage() {
  redirect('/app/employees/new');
}
