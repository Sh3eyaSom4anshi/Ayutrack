package com.ayutrack;

import com.ayutrack.config.DotenvSupport;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AyutrackApplication {

    public static void main(String[] args) {
        DotenvSupport.preloadProfilePropertyIfUnset();
        SpringApplication.run(AyutrackApplication.class, args);
    }
}
