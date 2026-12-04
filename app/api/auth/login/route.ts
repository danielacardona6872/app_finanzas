import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { usuario, password } = body as { usuario?: string; password?: string };

    const errores: Record<string, string> = {};

    // Validaciones de campo
    if (!usuario || typeof usuario !== 'string' || usuario.trim().length === 0) {
      errores.usuario = 'El usuario o correo electrónico es obligatorio.';
    } else if (usuario.trim().length < 3) {
      errores.usuario = 'El usuario debe tener al menos 3 caracteres.';
    }

    if (!password || typeof password !== 'string' || password.length === 0) {
      errores.password = 'La contraseña es obligatoria.';
    } else if (password.length < 4) {
      errores.password = 'La contraseña debe tener al menos 4 caracteres.';
    }

    if (Object.keys(errores).length > 0) {
      return NextResponse.json(
        {
          exito: false,
          mensaje: 'Por favor corrige los errores en el formulario.',
          errores,
        },
        { status: 400 }
      );
    }

    const usuarioLimpio = usuario!.trim().toLowerCase();

    // Verificación de credenciales simuladas en memoria (admin / admin)
    const esValido =
      (usuarioLimpio === 'admin' || usuarioLimpio === 'admin@finanzasclaras.com') &&
      password === 'admin';

    if (!esValido) {
      return NextResponse.json(
        {
          exito: false,
          mensaje: 'Usuario o contraseña incorrectos. Verifica tus credenciales.',
        },
        { status: 401 }
      );
    }

    // Respuesta exitosa con cookie de sesión
    const respuesta = NextResponse.json(
      {
        exito: true,
        mensaje: 'Inicio de sesión exitoso.',
        usuario: {
          nombre: 'admin',
          rol: 'Administrador',
          fechaInicio: new Date().toISOString(),
        },
      },
      { status: 200 }
    );

    // Cookie de sesión simple
    respuesta.cookies.set('finanzas_claras_sesion', 'admin', {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 días
    });

    return respuesta;
  } catch (error) {
    return NextResponse.json(
      {
        exito: false,
        mensaje: 'Error interno del servidor al procesar el inicio de sesión.',
      },
      { status: 500 }
    );
  }
}
