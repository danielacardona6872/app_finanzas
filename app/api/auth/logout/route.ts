import { NextResponse } from 'next/server';

export async function POST() {
  const respuesta = NextResponse.json(
    {
      exito: true,
      mensaje: 'Sesión cerrada correctamente.',
    },
    { status: 200 }
  );

  respuesta.cookies.set('finanzas_claras_sesion', '', {
    path: '/',
    maxAge: 0,
  });

  return respuesta;
}
