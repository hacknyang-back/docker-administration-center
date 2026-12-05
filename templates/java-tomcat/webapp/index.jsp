<%@ page contentType="text/html; charset=UTF-8" %>
<html><body>
<h1>Hello from Tomcat on DAC</h1>
<p>Java: <%= System.getProperty("java.version") %></p>
<p>Server: <%= application.getServerInfo() %></p>
</body></html>
