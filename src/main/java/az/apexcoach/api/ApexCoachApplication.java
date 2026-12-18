package az.apexcoach.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication (scanBasePackages = {"az.apexcoach.api", "shared"})
public class ApexCoachApplication {

    public static void main(String[] args) {
        SpringApplication.run(ApexCoachApplication.class, args);
    }

}
