package io.ionic.starter;

import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "RedLocal",
    permissions = @Permission(alias = "redLocal", strings = "android.permission.ACCESS_LOCAL_NETWORK")
)
public class RedLocalPlugin extends Plugin {

    @PluginMethod
    public void solicitar(PluginCall llamada) {
        if (Build.VERSION.SDK_INT < 37) {
            llamada.resolve(new JSObject().put("concedido", true));
        } else if (getPermissionState("redLocal") == PermissionState.GRANTED) {
            responder(llamada);
        } else {
            requestPermissionForAlias("redLocal", llamada, "responder");
        }
    }

    @PermissionCallback
    private void responder(PluginCall llamada) {
        boolean concedido = getPermissionState("redLocal") == PermissionState.GRANTED;
        llamada.resolve(new JSObject().put("concedido", concedido));
    }
}
